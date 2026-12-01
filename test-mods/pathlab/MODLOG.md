# Pathlab mod log

## Budget

- Paid asset generation: `$0`; no assets or paid APIs are used.
- Local services: LM Studio and the Python RL trainer only.

## Design and research

- Target: Minecraft Java Edition 26.3, Fabric, client-only and singleplayer.
- Flow: LM Studio chooses one validated cardinal goal; Q-learning supplies bounded waypoints; Baritone
  executes the waypoints.
- No game install/profile was found under the standard Minecraft or Prism Launcher paths checked.
  The task therefore stops short of launching a client or modifying a world.
- Baritone 26.3 API source and release metadata were checked at:
  - [Baritone 26.3 release](https://github.com/dysnasia/baritone-26.3/releases/tag/26.3)
  - [Baritone setup](https://github.com/dysnasia/baritone-26.3/blob/26.3/SETUP.md)
  - [Baritone custom goal API](https://github.com/dysnasia/baritone-26.3/blob/26.3/src/api/java/baritone/api/ICustomGoalProcess.java)
- The Baritone fork is explicitly experimental. The compile-only artifact is fetched from that release
  and SHA-256 verified; it is not redistributed in the mod jar.

## Verification

- LM Studio local server: available on `127.0.0.1:1234`; 10 local models listed; no model was loaded
  during initial diagnostics.
- LM Studio VLM inventory: `qwen/qwen3.5-9b` is loaded and available for vision requests.
- ComfyUI: running on `127.0.0.1:8188` with ComfyUI 0.47.0. No checkpoints are currently listed by
  `CheckpointLoaderSimple`, so asset generation requires a user-supplied API-format workflow.
- GPU: NVIDIA RTX 3070 with 8192 MiB of VRAM.
- Pillow: installed in the configured Python environment for deterministic PNG trimming, fitting, and
  contact-sheet generation.
- Asset pipeline: four pipeline unit tests pass; the local RL candidate selector chooses the
  visible, low-issue candidate. Structured LM Studio brief generation returned a validated
  `Blue Potion Icon` brief and wrote `assets/gen/smoke/brief.json` plus
  `assets/gen/smoke/llm_manifest.jsonl`.
- Content: the `pathlab_token` item, 16x16 texture, item definition, item model, English language
  entry, and four-redstone shapeless recipe were implemented. Fabric datagen wrote four generated
  JSON files under `fabric/src/main/generated`. A loader-neutral JUnit ID test passes.
- Playtest: Fabric 26.3 dev client reached the title screen and reloaded all resource managers.
  Pathlab logged initialization on Fabric. The windowed client and exact PID 21500 were stopped
  after startup verification. The dev profile had no signed Mojang session, so Realms/property
  requests returned 401 and were not used as mod-validation evidence.
- LM Studio request: the endpoint rejected `response_format.type=json_object`; Pathlab now sends a
  strict `json_schema`, disables Qwen reasoning for this short classification task, and caps output at
  128 tokens. The exact local request returned the validated goal `east`.
- RL policy: generated 100 state-goal actions; all three Python unit tests pass, including every
  start cell for each of the four allowed goals.
- Baritone: downloaded the 26.3 API jar and verified SHA-256
  `7f8de2b0686f660e27cb951c14741400c6aeaa4d24c61053e2b8be1fd1a88d2c`. Java compilation against
  `BaritoneAPI` and `ICustomGoalProcess` succeeds. The API jar is absent from the built mod jar.
- Runtime smoke: Fabric 26.3 quick play loaded the isolated `Test` world with Pathlab and Baritone.
  `/pathlab route take me north` selected the north goal, queued two RL waypoints and Baritone reached
  the goal. The generated shapeless recipe initially used 1.21-era object ingredients and was corrected
  to 26.3 string ingredient IDs before the successful re-run.
- RL bridge: the development client now serves `/health`, `/state`, `/frame`, `/episode/reset`,
  `/episode/stop` and bounded `/command` on `127.0.0.1:8765`. `/state` returned real singleplayer
  coordinates, health and hunger. `/frame` used Minecraft 26.3 `Screenshot.takeScreenshot`, returned
  a 427x240 PNG and passed live in-game verification. The bridge remains development-only.
- Build: `.\gradlew.bat build` succeeds; `node scripts/umm.mjs validate test-mods\pathlab --json`
  reports zero errors and warnings.
- Minecraft runtime: not run; no installed profile/world was found.
