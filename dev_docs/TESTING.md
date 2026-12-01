Combining **Baritone**, **LM Studio** (LLMs/VLMs), and **Reinforcement Learning (RL)** turns a Minecraft dev environment into an automated playtesting, smoke-testing, and training harness. Because each tool operates at a different latency and abstraction level, the cleanest setup separates **low-level execution**, **high-level reasoning**, and **reward-driven policy training**.

---

### 1. Recommended Architecture

Instead of forcing a VLM or RL policy to click raw mouse pixels every tick, treat **Baritone** as your deterministic movement/action actuator and **LM Studio** + **RL** as your decision and evaluation layers:

| Layer                                | Tool / Component                                                       | Role in Mod Dev                                                                                                         | Latency / Cadence             |
| ------------------------------------ | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| **Actuator & Navigation**            | **Baritone** (`cabaletta/baritone`)                                    | Pathfinding (`#goto`), mining (`#mine`), building (`#build`), exploration (`#explore`), and safe traversal.             | Every game tick (20 TPS)      |
| **High-Level Planner & VLM Critic**  | **LM Studio** (local server on `http://localhost:1234`)                | Reads screenshots (VLM) + mod state/logs to spot UI/rendering glitches, pick goals, or emit structured JSON tool calls. | Every 1–5 seconds or on event |
| **Low-Level Policy / Stress Tester** | **RL Agent** (e.g., Gymnasium + Stable-Baselines3 / CleanRL in Python) | Learns or tests edge cases (combat, custom mod mechanics, item loops, survival) using structured state + rewards.       | Every few ticks or episode    |
| **Bridge / Harness**                 | **Fabric / NeoForge / Forge Test Mod** + local HTTP/WebSocket bridge   | Exposes player/world/mod state, executes Baritone commands or actions, captures frames/logs, and resets test worlds.    | Per step / per episode        |

---

### 2. Core Workflows for Mod Development

#### Playtesting & Smoke Testing

- **Automated world & mod smoke tests:** Spawn the bot in a test world with your mod loaded, issue Baritone goals (`#goto`, `#mine`, `#explore`), and interact with your mod's blocks, items, or GUIs while watching `latest.log` / `debug.log` for exceptions, crashes, or tick stalls.
- **VLM visual inspection:** Periodically send a viewport screenshot + recent log lines to a vision-capable model in LM Studio (`POST /v1/chat/completions` or LM Studio's REST API) with a strict **JSON schema** asking for:
- Missing textures, z-fighting, broken GUIs, or unexpected entities.
- Whether the bot is stuck or progressed toward the test objective.

- **Previewing & live play:** Run an interactive loop where LM Studio acts as a co-pilot or QA director—issuing high-level commands (e.g., _"walk to the new shrine, place the custom machine, and report any visual issues"_) while you watch live in-game.

#### Reinforcement Learning & Training

- **Action space design:** Give the RL agent high-level discrete/parameterized actions backed by Baritone (e.g., _navigate to nearest target block_, _mine resource_, _use held item_, _open/interact with mod block_, _abort/retreat_) rather than raw 60 Hz mouse/keyboard deltas.
- **Observation space:** Combine compact numerical state (health, hunger, position, inventory counts, distance to objective, custom mod block/energy values) with optional downscaled frames (e.g., `84x84` or `128x128`) so training doesn't bottleneck on rendering or GPU VRAM.
- **Reward & reset loop:** Define clear dense/sparse rewards (reaching a custom dimension/structure, crafting a modded item, surviving hazard zones) and penalize deaths, getting stuck, or mod errors. Use deterministic test worlds/structures or command resets between episodes.

---

### 3. Practical Engineering Tips

1. **Keep VLM calls off the hot path:** Local VLMs in LM Studio take hundreds of milliseconds to seconds per frame. Trigger VLM checks on **milestones, stuck detection, or periodic QA intervals** (e.g., every 3–5 seconds), not every tick.
2. **Use structured outputs for tool/command selection:** Request JSON schema responses from LM Studio so your bridge never has to regex free-form prose before calling Baritone or your mod's test hooks.
3. **Watch GPU contention:** Running Minecraft shaders/high resolution, an RL trainer, and a VLM in LM Studio simultaneously can exhaust VRAM and tank frame/token speed. Lower Minecraft resolution/render distance during headless or batch runs, or run LM Studio on a separate GPU/machine over your local network if available.
4. **Decouple mod logic from client UI when possible:** Put core mod state assertions and test hooks in a lightweight dev/test bridge so automated runs stay fast and repeatable even when visual checks are disabled.
