# Testing Guide

Reviewed **2026-12-01**. This guide covers how this repository tests itself, the order in which to
test a Minecraft mod, and how to add automated playtesting with **Baritone**, **LM Studio** (local
LLMs and VLMs) and **reinforcement learning (RL)**. A worked implementation is in
[BLUEPRINT.md](BLUEPRINT.md).

## 1. Testing this toolkit

| Command | What it checks | Runs in CI |
| --- | --- | --- |
| `npm test` | TypeScript, plugin manifest lint, Markdown lint, catalog doc drift, engine unit tests (`test/engine.test.mjs`), bundle | ✅ |
| `npm run test:integration` | Real VS Code (`@vscode/test-electron`): activation, every contributed command, the task provider, validation diagnostics, the Mod Studio webview, and a real Gradle wrapper run (set `UMM_IT_JAVA_HOME` to a JDK 25) | ✅ under xvfb |
| CI `template` job | Scaffolds a mod with `umm new`, validates it, and runs `./gradlew build` on Java 25 | ✅ |

## 2. Testing a mod: cheapest checks first

| Step | Tool | Catches |
| --- | --- | --- |
| 1. Static checks | `umm validate`, the Mod Studio **Health** tab, the Problems panel | Broken descriptors, missing entrypoints and mixin classes, mod-id drift, Java/Gradle mismatches, 26.x Loom mistakes, committed secrets |
| 2. Build | `gradlew build` (**Minecraft: Build**) | Compile errors, configuration-cache problems, resource expansion |
| 3. Unit tests | `gradlew :common:test` (JUnit) | Pure logic in the loader-neutral module |
| 4. Data generation | `runDatagen` / `runData` and review the diff | Drift between generated and committed JSON |
| 5. GameTests | `runGameTestServer` / `runGametest` (**Minecraft: Run Game Tests**) | In-world behaviour, headless and deterministic |
| 6. Dev server and client | **Run Server**, **Run Client** / **Debug Client**, then `umm_logs` or **Open Latest Crash Report** | Startup crashes, side-safety bugs (client classes on the server), rendering |
| 7. Automated playtesting | Baritone + LM Studio + RL (sections 3–6 below) | Visual glitches, stuck progressions, edge cases across long play sessions |

Only move down the table once the earlier steps pass. Automated playtesting is the most expensive
step and the least deterministic.

## 3. Automated playtesting architecture

Don't have a VLM or RL policy click raw mouse pixels every tick. Use **Baritone** as a deterministic
movement and action actuator, with **LM Studio** and **RL** as the decision and evaluation layers:

| Layer | Tool / component | Role in mod development | Cadence |
| --- | --- | --- | --- |
| Actuator and navigation | **Baritone** ([cabaletta/baritone](https://github.com/cabaletta/baritone); 1.20.0 targets 26.3) | Pathfinding (`#goto`), mining (`#mine`), building (`#build`), exploration (`#explore`), safe traversal | Every game tick (20 TPS) |
| High-level planner and VLM critic | **LM Studio** (local server at `http://localhost:1234`) | Reads screenshots, mod state and logs to spot UI or rendering glitches, choose goals and emit structured JSON tool calls | Every 1–5 s, or on events |
| Low-level policy and stress tester | **RL agent** (Gymnasium with Stable-Baselines3 or CleanRL) | Learns or probes edge cases (combat, custom mechanics, item loops, survival) from structured state and rewards | Every few ticks, or per episode |
| Bridge and harness | **Fabric / NeoForge / Forge test mod** with a localhost HTTP or WebSocket bridge | Exposes player, world and mod state, runs Baritone commands, captures frames and logs, resets test worlds | Per step or per episode |

**Boundaries.** Dev and single-player worlds only, never public servers. Bind the bridge to
`127.0.0.1`, and keep it and Baritone out of release jars. [BLUEPRINT.md](BLUEPRINT.md#boundaries)
has the details.

## 4. Playtesting and smoke testing

- **Automated world and mod smoke tests:** spawn the bot in a test world with your mod loaded. Give it
  Baritone goals (`#goto`, `#mine`, `#explore`) and interact with your mod's blocks, items and GUIs.
  Meanwhile, watch `latest.log` and `debug.log` (or `umm_logs`) for exceptions, crashes and tick stalls.
- **VLM visual inspection:** periodically send a screenshot of the viewport and recent log lines to a
  vision-capable model in LM Studio (`POST /v1/chat/completions`), with a strict **JSON schema** that
  asks for:
  - missing textures, z-fighting, broken GUIs or unexpected entities;
  - whether the bot is stuck or has progressed toward the test objective.
- **Live co-pilot runs:** run an interactive loop where LM Studio acts as the QA director. It issues
  high-level commands such as *"walk to the new shrine, place the custom machine and report any
  visual issues"* while you watch in game.

Treat VLM findings as leads. Confirm them in the logs or with a GameTest before filing a bug.

## 5. Reinforcement learning

- **Action space:** give the agent high-level discrete or parameterised actions backed by Baritone:
  navigate to the nearest target block, mine a resource, use the held item, open or interact with a
  mod block, abort or retreat. Avoid raw 60 Hz mouse and keyboard deltas.
- **Observation space:** combine compact numeric state (health, hunger, position, inventory counts,
  distance to the objective, custom block or energy values) with optional downscaled frames (for
  example `84×84` or `128×128`), so that rendering and GPU memory don't bottleneck training.
- **Rewards and resets:** define clear dense or sparse rewards, such as reaching a custom dimension or
  structure, crafting a modded item or surviving a hazard zone. Penalise deaths, getting stuck and mod
  errors. Reset between episodes with deterministic test worlds, structure reloads or commands.

## 6. Practical engineering tips

1. **Keep VLM calls off the hot path.** Local VLMs take from hundreds of milliseconds to several seconds
   per frame. Trigger checks on milestones, when stuck detection fires, or every 3–5 seconds, never on
   every tick.
2. **Use structured outputs.** Request JSON schema responses from LM Studio, so the bridge never has to
   parse free-form prose with regular expressions before calling Baritone or your test hooks.
3. **Watch GPU contention.** Minecraft with shaders, an RL trainer and a VLM running together can
   exhaust video memory and slow frames and tokens. Lower the resolution and render distance for batch
   runs, or run LM Studio on a separate GPU or another machine on your local network.
4. **Decouple test hooks from the client UI.** Put state assertions and test hooks in a lightweight dev
   bridge, so automated runs stay fast and repeatable when visual checks are turned off.
5. **Keep runs reproducible.** Use fixed world seeds, structure templates and a fixed RL seed, and
   save the log and the decision trace for every run.
