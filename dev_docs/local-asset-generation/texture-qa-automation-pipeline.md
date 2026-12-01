# Minecraft Mod Texture & QA Automation Pipeline

> [!NOTE]
> **Status, reviewed 2026-12-01.** Design reference with runnable snippets for a local, dev-only QA setup.
> These scripts are **not yet packaged** in this repository: see backlog items H-01–H-04 in
> [TODO.md](../TODO.md). Run everything against dev or single-player worlds only, and bind every service
> to `127.0.0.1`.

**Series:** [overview](README.md) · [guide](asset-generation-guide.md) · [texture automation](texture-qa-automation-pipeline.md) · [texture QA pipeline](texture-qa-pipeline.md) · [automation harness](automation-harness.md)

Here are four ready-to-run automation pieces wiring **ComfyUI**, **FFmpeg**, **Blender**, and **Blockbench** into your Minecraft mod workflow.

---

## 1. ComfyUI to MC Textures (Python)

Queues a ComfyUI prompt via `/prompt`, polls `/history/{id}`, downloads the output image, snaps it to crisp pixel art with nearest-neighbor scaling, and writes it into your mod's texture directory:

```python
import time
import uuid
from io import BytesIO
from pathlib import Path

import requests
from PIL import Image

COMFY_URL = "http://127.0.0.1:8188"
MC_TEXTURE_OUT = Path("src/main/resources/assets/yourmod/textures/block/generated_ore.png")

def generate_mc_texture(workflow: dict, pixel_size: int = 16, out_path: Path = MC_TEXTURE_OUT, timeout_s: float = 300):
    client_id = str(uuid.uuid4())
    res = requests.post(f"{COMFY_URL}/prompt", json={"prompt": workflow, "client_id": client_id}, timeout=30)
    res.raise_for_status()
    prompt_id = res.json()["prompt_id"]

    # Poll ComfyUI until history records outputs (bounded, so a stuck queue cannot hang the pipeline)
    outputs = None
    deadline = time.monotonic() + timeout_s
    while outputs is None:
        if time.monotonic() > deadline:
            raise TimeoutError(f"ComfyUI prompt {prompt_id} did not finish within {timeout_s}s")
        time.sleep(0.5)
        hist = requests.get(f"{COMFY_URL}/history/{prompt_id}", timeout=30).json()
        if prompt_id in hist:
            outputs = hist[prompt_id].get("outputs", {})

    # Grab first generated image
    for node_out in outputs.values():
        images = node_out.get("images", [])
        if images:
            img_info = images[0]
            params = {
                "filename": img_info["filename"],
                "subfolder": img_info.get("subfolder", ""),
                "type": img_info.get("type", "output"),
            }
            raw = requests.get(f"{COMFY_URL}/view", params=params, timeout=60).content
            im = Image.open(BytesIO(raw)).convert("RGBA")

            # Crisp pixel-art downscale for Minecraft
            pixel_im = im.resize((pixel_size, pixel_size), resample=Image.Resampling.NEAREST)
            out_path.parent.mkdir(parents=True, exist_ok=True)
            pixel_im.save(out_path)
            return out_path

    raise RuntimeError("ComfyUI finished without producing an image.")

```

---

## 2. FFmpeg QA Clip Pipeline (Bash / Python)

Assuming your test harness saves timestamped or indexed frames (`frame_00001.png`, ...) during Baritone smoke tests or RL episodes:

```bash
# 1. Stitch a sequence of captured test/RL frames into a shareable MP4
ffmpeg -y -framerate 20 -i run_frames/frame_%05d.png \
  -c:v libx264 -pix_fmt yuv420p -crf 20 \
  qa_clips/episode_01.mp4

# 2. Extract 1 frame per second around a failure window (e.g., starting at 00:00:12 for 6 seconds)
#    Feed these PNGs directly to your LM Studio VLM endpoint for root-cause inspection
ffmpeg -y -ss 00:00:12 -t 6 -i qa_clips/episode_01.mp4 \
  -vf "fps=1,scale=960:-1:flags=lanczos" \
  failure_review/ep01_fail_%02d.png

```

---

## 3. Blender Headless Preview (`render_preview.py`)

Run headless (`blender --background --python render_preview.py -- path/to/model.glb out_dir/`) to render multi-angle views with `CYCLES` or `BLENDER_EEVEE_NEXT` (using `EEVEE` for fast local previews) and nearest-neighbor texture sampling so blocky textures stay sharp:

```python
import sys
import math
from pathlib import Path
import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1 :]
model_path = Path(argv[0])
out_dir = Path(argv[1])
out_dir.mkdir(parents=True, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)

# Import GLTF/GLB or OBJ exported from Blockbench/Blender
if model_path.suffix.lower() in {".glb", ".gltf"}:
    bpy.ops.import_scene.gltf(filepath=str(model_path))
elif model_path.suffix.lower() == ".obj":
    bpy.ops.wm.obj_import(filepath=str(model_path))

# Force nearest-neighbor interpolation on all image textures
for img in bpy.data.images:
    img.colorspace_settings.name = "sRGB"
for mat in bpy.data.materials:
    if mat.use_nodes and mat.node_tree:
        for node in mat.node_tree.nodes:
            if node.type == "TEX_IMAGE":
                node.interpolation = "Closest"

scene = bpy.context.scene
scene.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in bpy.data.scenes[0].render.bl_rna.properties["engine"].enum_items else "BLENDER_EEVEE"
scene.render.resolution_x = 512
scene.render.resolution_y = 512
scene.render.film_transparent = True

# Add camera & soft directional light
cam_data = bpy.data.cameras.new("PreviewCam")
cam_obj = bpy.data.objects.new("PreviewCam", cam_data)
scene.collection.objects.link(cam_obj)
scene.camera = cam_obj

light_data = bpy.data.lights.new("KeyLight", type="SUN")
light_data.energy = 3.0
light_obj = bpy.data.objects.new("KeyLight", light_data)
scene.collection.objects.link(light_obj)
light_obj.rotation_euler = (math.radians(45), math.radians(20), math.radians(35))

# Orbit 4 angles around origin
angles_deg = [35, 125, 215, 305]
radius = 3.2
for idx, yaw in enumerate(angles_deg):
    rad = math.radians(yaw)
    cam_obj.location = Vector((radius * math.cos(rad), radius * math.sin(rad), 1.8))
    direction = Vector((0.0, 0.0, 0.5)) - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = str(out_dir / f"angle_{idx}_{yaw}deg.png")
    bpy.ops.render.render(write_still=True)

```

---

## 4. Blockbench Headless Preview

Blockbench itself is an Electron/web desktop app rather than a native headless CLI renderer, so **true headless rendering without a running Blockbench window** relies on community/headless tooling rather than built-in CLI flags:

- **Headless `.bbmodel` MCP / Node server (no GUI window required):** Projects like `blockbench-mcp-plugin` ship a headless stdio server (`bbmodel_*` tools) that can validate, inspect, convert, and render `.bbmodel` files—note that headless render tools require a recent Node runtime and a GPU.
- **Fallback when no headless Blockbench renderer works in your environment:** Convert/export your model to `.gltf`/`.glb` or `.obj` and run the **Blender headless preview script** above—it is deterministic, scriptable, and avoids launching a desktop GUI window.
- **Live editor automation:** If you already keep Blockbench open during modeling, a desktop/MCP bridge (`set_camera_angle`, `capture_screenshot`) can capture viewport screenshots directly from the active editor session.
