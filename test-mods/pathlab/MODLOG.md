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
  - https://github.com/dysnasia/baritone-26.3/releases/tag/26.3
  - https://github.com/dysnasia/baritone-26.3/blob/26.3/SETUP.md
  - https://github.com/dysnasia/baritone-26.3/blob/26.3/src/api/java/baritone/api/ICustomGoalProcess.java
- The Baritone fork is explicitly experimental. The compile-only artifact is fetched from that release
  and SHA-256 verified; it is not redistributed in the mod jar.

## Verification

- LM Studio local server: available on `127.0.0.1:1234`; 10 local models listed; no model was loaded
  during initial diagnostics.
- LM Studio request: the endpoint rejected `response_format.type=json_object`; Pathlab now sends a
  strict `json_schema`, disables Qwen reasoning for this short classification task, and caps output at
  128 tokens. The exact local request returned the validated goal `east`.
- RL policy: generated 100 state-goal actions; all three Python unit tests pass, including every
  start cell for each of the four allowed goals.
- Baritone: downloaded the 26.3 API jar and verified SHA-256
  `7f8de2b0686f660e27cb951c14741400c6aeaa4d24c61053e2b8be1fd1a88d2c`. Java compilation against
  `BaritoneAPI` and `ICustomGoalProcess` succeeds. The API jar is absent from the built mod jar.
- Build: `.\gradlew.bat build` succeeds; `node scripts/umm.mjs validate test-mods\pathlab --json`
  reports zero errors and warnings.
- Minecraft runtime: not run; no installed profile/world was found.
