# Local Asset Generation & QA

![Status](https://img.shields.io/badge/status-design%20reference-blue?style=flat-square)
![Reviewed](https://img.shields.io/badge/reviewed-2026--12--01-blue?style=flat-square)
![Scope](https://img.shields.io/badge/scope-dev%20only-orange?style=flat-square)

Designs and runnable snippets for a **local, dev-only** asset and QA pipeline. It covers Blockbench,
LibreSprite, Blender, FFmpeg, ComfyUI, LM Studio and a Baritone-driven test bridge. Packaging these
into a tested harness is planned in [PLAN.md](../PLAN.md) (milestone 0.5, items H-01 to H-04).

| Doc | What's inside |
| --- | --- |
| [asset-generation-guide.md](asset-generation-guide.md) | The tool matrix, how the pipelines connect, and port and GPU hygiene |
| [texture-qa-automation-pipeline.md](texture-qa-automation-pipeline.md) | ComfyUI → pixel texture, FFmpeg QA clips, headless Blender previews, Blockbench preview options |
| [texture-qa-pipeline.md](texture-qa-pipeline.md) | `FrameRecorder`, LibreSprite batch export, animated strips, a unified ComfyUI + Blender + VLM QA script |
| [automation-harness.md](automation-harness.md) | `LogErrorWatchdog`, the Baritone + VLM smoke runner, and the `MinecraftBaritoneEnv` Gymnasium environment |

```mermaid
flowchart LR
    C[ComfyUI :8188] -->|raw art| P[Pixelate / LibreSprite]
    P -->|16×16 PNG| S[(build/generated_assets)]
    S --> B[Blender headless previews]
    B --> V[LM Studio VLM :1234]
    S --> V
    V -->|approved| R[src/main/resources/assets]
    R --> MC[Minecraft dev client + bridge :8765]
    MC -->|frames| F[FFmpeg clips]
    MC -->|state / logs| W[LogErrorWatchdog]
    W --> V
```

See also [TESTING.md](../TESTING.md) for where this sits in the testing order, and
[BLUEPRINT.md](../BLUEPRINT.md) for the bridge endpoints.
