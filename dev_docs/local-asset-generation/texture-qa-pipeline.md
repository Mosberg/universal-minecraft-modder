# Minecraft Texture QA Pipeline

> [!NOTE]
> **Status, reviewed 2026-12-01.** Design reference with runnable snippets for a local, dev-only QA setup.
> These scripts are **not yet packaged** in this repository: see backlog items H-01–H-04 in
> [TODO.md](../TODO.md). Run everything against dev or single-player worlds only, and bind every service
> to `127.0.0.1`.
> `comfy_mc_textures` refers to the ComfyUI script in [texture-qa-automation-pipeline.md](texture-qa-automation-pipeline.md).

**Series:** [overview](README.md) · [guide](asset-generation-guide.md) · [texture automation](texture-qa-automation-pipeline.md) · [texture QA pipeline](texture-qa-pipeline.md) · [automation harness](automation-harness.md)

Here are the three remaining pieces wired together: **auto-capturing Minecraft frames** for FFmpeg/VLM inspection, **LibreSprite batch/scripted sprite export**, and a **unified QA script** that runs ComfyUI texture generation, Blender preview rendering, and LM Studio VLM verification.

---

## 1. Auto-Capture Minecraft Frames (for FFmpeg & Failure Triage)

Extend your Java bridge's `/state` or a dedicated `/frame` endpoint so your Python runner can capture frames at a steady cadence or save a rolling ring buffer and flush it when a test fails or an error log appears:

### Python Recorder + Failure Extractor

```python
import base64
import subprocess
import time
from collections import deque
from pathlib import Path
import requests

MC_BRIDGE = "http://127.0.0.1:8765"

class FrameRecorder:
    def __init__(self, out_dir: Path, fps: int = 10, ring_seconds: int = 15):
        self.out_dir = out_dir
        self.out_dir.mkdir(parents=True, exist_ok=True)
        self.fps = fps
        self.interval = 1.0 / fps
        self.ring = deque(maxlen=fps * ring_seconds)
        self.index = 0

    def capture_once(self, keep_on_disk: bool = True) -> Path | None:
        img_b64 = requests.get(f"{MC_BRIDGE}/screenshot", timeout=5).json()["image_base64"]
        raw_png = base64.b64decode(img_b64)
        self.ring.append((time.time(), raw_png))

        if not keep_on_disk:
            return None

        self.index += 1
        frame_path = self.out_dir / f"frame_{self.index:05d}.png"
        frame_path.write_bytes(raw_png)
        return frame_path

    def flush_ring_to_dir(self, failure_dir: Path) -> list[Path]:
        failure_dir.mkdir(parents=True, exist_ok=True)
        saved = []
        for i, (_, png_bytes) in enumerate(self.ring):
            p = failure_dir / f"fail_{i:04d}.png"
            p.write_bytes(png_bytes)
            saved.append(p)
        return saved

def frames_to_mp4(frames_glob: str, out_mp4: Path, fps: int = 10):
    out_mp4.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            "ffmpeg", "-y",
            "-framerate", str(fps),
            "-i", frames_glob,
            "-c:v", "libx264",
            "-pix_fmt", "yuv420p",
            "-crf", "20",
            str(out_mp4),
        ],
        check=True,
    )

```

---

## 2. LibreSprite Batch Sprites

LibreSprite supports non-UI execution via `--batch` (and Lua scripting via `--script`). Use `--batch` with a `.ase` / `.aseprite` / `.png` source to scale, convert, or run a Lua export script across multiple sprite files:

```bash
# Batch-scale item/block sprites with nearest-neighbor resampling into a staging folder
for src in sprites_src/*.aseprite; do
  base="$(basename "${src%.*}")"
  libresprite --batch "$src" \
    --scale 1 \
    --save-as "build/sprites_out/${base}.png"
done

```

For multi-frame animations or vertical Minecraft texture strips (where `00_item.png`, `01_item.png`, ... are stacked vertically into a single `item.png` + `item.png.mcmeta`), you can export frames from LibreSprite and stack them cleanly with Pillow:

```python
from pathlib import Path
from PIL import Image

def stack_vertical_mc_strip(frame_paths: list[Path], out_png: Path):
    frames = [Image.open(p).convert("RGBA") for p in frame_paths]
    w, h = frames[0].size
    strip = Image.new("RGBA", (w, h * len(frames)))
    for idx, (path, im) in enumerate(zip(frame_paths, frames)):
        if im.size != (w, h):
            raise ValueError(f"Frame {path} size {im.size} != {(w, h)}")
        strip.paste(im, (0, idx * h))
    out_png.parent.mkdir(parents=True, exist_ok=True)
    strip.save(out_png)

```

---

## 3. Unified QA Script (ComfyUI + Blender Preview + LM Studio VLM)

This script generates a texture through ComfyUI, renders multi-angle previews of a 3D model via headless Blender, and sends the resulting images to LM Studio (`localhost:1234`) with a strict JSON schema to approve or flag visual defects before copying into your mod's resource pack:

```python
import base64
import json
import shutil
import subprocess
from pathlib import Path
from openai import OpenAI

# Assumes generate_mc_texture(...) from earlier is available in your module
from comfy_mc_textures import generate_mc_texture

client = OpenAI(base_url="http://127.0.0.1:1234/v1", api_key="lm-studio")

ASSET_QA_SCHEMA = {
    "type": "json_schema",
    "json_schema": {
        "name": "asset_qa_report",
        "strict": True,
        "schema": {
            "type": "object",
            "properties": {
                "approved": {"type": "boolean"},
                "issues": {"type": "array", "items": {"type": "string"}},
                "summary": {"type": "string"}
            },
            "required": ["approved", "issues", "summary"],
            "additionalProperties": False
        }
    }
}

def img_to_data_url(path: Path) -> str:
    b64 = base64.b64encode(path.read_bytes()).decode("ascii")
    return f"data:image/png;base64,{b64}"

def run_asset_qa(
    workflow: dict,
    model_glb: Path,
    staged_tex: Path,
    final_tex: Path,
    preview_dir: Path,
    vlm_model: str = "loaded-vlm-identifier",
):
    # 1. Generate pixel texture via ComfyUI -> staging
    generate_mc_texture(workflow=workflow, pixel_size=16, out_path=staged_tex)

    # 2. Render 4 angles headlessly in Blender
    subprocess.run(
        ["blender", "--background", "--python", "render_preview.py", "--", str(model_glb), str(preview_dir)],
        check=True,
    )

    # 3. Inspect staged texture + Blender angles in LM Studio VLM
    preview_images = sorted(preview_dir.glob("angle_*.png"))
    content = [
        {
            "type": "text",
            "text": (
                "Inspect this 16x16 Minecraft texture and 4 rendered preview angles. "
                "Flag blurry upscaling, noisy artifacts, clipping, or awkward contrast."
            ),
        },
        {"type": "image_url", "image_url": {"url": img_to_data_url(staged_tex)}},
    ]
    for p in preview_images:
        content.append({"type": "image_url", "image_url": {"url": img_to_data_url(p)}})

    resp = client.chat.completions.create(
        model=vlm_model,
        response_format=ASSET_QA_SCHEMA,
        messages=[
            {"role": "system", "content": "You are a strict visual QA reviewer for Minecraft mod assets."},
            {"role": "user", "content": content},
        ],
    )

    report = json.loads(resp.choices[0].message.content)
    print("QA Report:", json.dumps(report, indent=2))

    # 4. Promote only if approved
    if report["approved"]:
        final_tex.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(staged_tex, final_tex)
        print(f"Promoted texture to {final_tex}")
    else:
        print("Held back texture due to QA issues.")
    return report

```

Video: [How to Make a Sprite Sheet Easily in LibreSprite](https://www.youtube.com/watch?v=TPXzVd7b5Fg). It provides a quick visual walkthrough of creating sprite sheets in LibreSprite to complement the batch export and frame-stacking pipeline above.
