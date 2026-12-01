# Local Asset Generation and Testbench Integration Guide

> [!NOTE]
> **Status, reviewed 2026-12-01.** Design reference with runnable snippets for a local, dev-only QA setup.
> These scripts are **not yet packaged** in this repository: see backlog items H-01–H-04 in
> [TODO.md](../TODO.md). Run everything against dev or single-player worlds only, and bind every service
> to `127.0.0.1`.

**Series:** [overview](README.md) · [guide](asset-generation-guide.md) · [texture automation](texture-qa-automation-pipeline.md) · [texture QA pipeline](texture-qa-pipeline.md) · [automation harness](automation-harness.md)

Adding **Blockbench**, **LibreSprite**, **Blender**, **FFmpeg**, **ComfyUI**, and supporting local utilities turns your machine into a full local **asset generation, media/video QA, 3D/model pipeline, and RL/VLM testbench** alongside Minecraft and Baritone.

---

## 1. Updated Local Tool Matrix

| Tool | Role in Mod Dev & QA | Automation / Integration Hook |
| --- | --- | --- |
| **Blockbench** | Author and validate Minecraft block/item/entity models, animations, and UV textures. | Edit `.bbmodel` / `.json` / `.png` files in your resource pack folder; hot-reload in Minecraft (`F3 + T`) after edits. |
| **LibreSprite** | Create and batch-edit pixel art sprites, item icons, and animated sprite sheets. | CLI sprite export/conversion (`libresprite --batch ...` or scripting) + Python/Pillow post-processing into `assets/<modid>/textures/`. |
| **Blender** | Bake high-poly-to-low-poly normal/AO maps, render turntable previews, or prototype complex meshes/animations. | Headless CLI (`blender --background --python script.py`) to export meshes/textures or render preview images for VLM inspection. |
| **FFmpeg** | Record gameplay/RL episodes into videos, extract key frames for VLM/bug review, and convert frame sequences. | CLI (`ffmpeg -framerate 20 -i frame_%04d.png -c:v libx264 -pix_fmt yuv420p out.mp4` or frame extraction for failure clips). |
| **ComfyUI** | Local diffusion/image pipeline (`http://127.0.0.1:8188`) for generating concept textures, variations, or UI mockups. | REST API (`POST /prompt` + `GET /history/{prompt_id}` + `GET /view`) triggered from Python before pixelation/downscaling. |
| **LM Studio** | Local LLM/VLM server (`http://127.0.0.1:1234`) for visual QA, log triage, and test planning. | OpenAI-compatible API (`/v1/chat/completions`) with structured JSON outputs. |
| **Baritone + MC Bridge** | Movement/action actuator (`#goto`, `#mine`, `#build`) + mod state/screenshot/command server. | Local HTTP/WebSocket bridge (`http://127.0.0.1:8765`) + Gymnasium RL loop. |

---

## 2. Practical Pipelines Connecting These Tools

### A. AI Concept → Pixel Art → Minecraft Texture Pipeline

1. **Generate raw art in ComfyUI:** Call ComfyUI's `/prompt` API with a workflow that outputs a clean base image without heavy noise.
2. **Downscale & quantize in Python / LibreSprite:** Resize to target Minecraft resolution (e.g., `16x16` or `32x32`), quantize palette colors, and align frames in LibreSprite so animations don't shimmer.
3. **Map & test in Blockbench / Blender:** Assign textures to model faces in Blockbench (or bake maps in Blender), drop into `src/main/resources/assets/<modid>/`, and trigger resource reload (`F3 + T`) in the running Minecraft client.
4. **Verify visually with LM Studio VLM:** Have the QA script walk Baritone near the placed block/item, grab a screenshot via the MC bridge, and ask the VLM to flag bad UVs, clipping, or off-style colors.

### B. Gameplay / RL Recording & Failure Clip Pipeline (FFmpeg)

1. **Buffer frames during runs:** Save screenshots on an interval or ring buffer during Baritone smoke tests and RL episodes.
2. **Stitch episode replays:** Use `ffmpeg` to assemble successful or failed RL/QA runs into short `.mp4` clips tagged with seed, reward, or exception type.
3. **Extract failure frames for VLM/human review:** Pull specific timestamps around crashes, stuck loops, or reward drops so you inspect only the moments that matter.

### C. Headless Blender Previews for Mod Assets

- Run `blender --background --python render_asset.py` in CI or a local script whenever a model or texture changes to render clean multi-angle images for quick visual diffing before launching a full Minecraft world.

---

## 3. Resource & Port Hygiene on One Machine

Running **Minecraft**, **Baritone**, **LM Studio**, **ComfyUI**, and **Blender/FFmpeg** locally competes for **VRAM**, **GPU compute**, and **ports**:

- **Avoid simultaneous heavy GPU loads:** Unload or pause large ComfyUI checkpoints while running a heavy LM Studio VLM + Minecraft, or queue jobs sequentially in Python (`ComfyUI` → `MC/Baritone` → `LM Studio` → `FFmpeg`).
- **Keep ports distinct:**
  - MC test bridge: `127.0.0.1:8765`
  - LM Studio API: `127.0.0.1:1234`
  - ComfyUI API: `127.0.0.1:8188`

- **Keep generated assets isolated:** Write ComfyUI/LibreSprite/Blender outputs to a staging folder (e.g., `build/generated_assets/`) first, validate dimensions and file names, and copy approved files into `src/main/resources/` so broken generations don't corrupt your working mod tree.

## Scripts

The ready-to-run automation pieces (ComfyUI → texture, FFmpeg clips, headless Blender previews,
Blockbench options) are in [texture-qa-automation-pipeline.md](texture-qa-automation-pipeline.md).
Frame capture, LibreSprite batch export and the unified QA script are in
[texture-qa-pipeline.md](texture-qa-pipeline.md).
