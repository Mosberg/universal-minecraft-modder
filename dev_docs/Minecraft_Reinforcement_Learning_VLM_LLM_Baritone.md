# **Minecraft Reinforcement Learning (RL) + VLM/LLM + Baritone**

Building a high-speed, reliable **Minecraft Reinforcement Learning (RL) + VLM/LLM + Baritone** stack requires separating **low-level motor/pathing execution** from **high-level reasoning and policy updates**. A vision-language model (VLM) or large language model (LLM) running locally at interactive speeds cannot—and should not—issue raw 20 Hz keyboard/mouse micro-actions every tick. Instead, the cleanest pattern is **Hierarchical RL / Tool-Use Agency**: Baritone (and custom Fabric/NeoForge action primitives) handles deterministic pathfinding, mining, and navigation, while your VLM/LLM planner and RL trainer operate over structured state observations, screenshots, and skill/option calls.

---

## 1. Required Core Stack (What You Actually Need)

- **Minecraft Client & Mod Loader (Fabric or NeoForge):** Use a modern, stable client build with a lightweight mod loader so you can expose clean observation/action hooks and run Baritone without GUI bloat. Avoid unmodded screen-scraping alone if you want deterministic resets and state ground truth.
- **Baritone (Pathfinding & Navigation Engine):** Acts as your low-level navigation/mining executor (via `#goto`, `#mine`, `#follow`, or programmatic Baritone API calls inside a companion mod). Ensure your Baritone build matches your exact Minecraft version and loader (for example, Fabric/NeoForge builds targeting modern 2026 releases or pinned LTS versions like 1.20.1 / 1.21.x).
- **LM Studio (Local VLM + LLM Inference Server):** Run LM Studio in local server mode (exposing an OpenAI-compatible HTTP/WebSocket endpoint on `localhost:1234`).
- **VLM role:** Inspects live viewport frames (plus inventory/HUD crops) to ground spatial state, detect hazards, and verify subgoal completion.
- **LLM role:** Handles high-level task decomposition, code/command generation, reflection, or trajectory critique when visual grounding isn't needed every step.

- **RL / Agent Harness (Python):** Connects your Minecraft environment wrapper, LM Studio endpoint, and Baritone bridge. For VLM/LLM policy training or benchmarking, modular frameworks (such as **Bedrock-RL** style YAML-driven deterministic rollouts/verifiers or custom Gymnasium/GRPO/RLOO/SFT loops) let you swap trainers without breaking the environment reset or reward verifier.

---

## 2. Recommended Architecture & Best Practices ("Fastest, Best, Seamless")

- **Split Fast Execution from Slow Reasoning:**
- Keep tick-level movement, obstacle avoidance, and block breaking inside **Baritone + Java/Python primitives**.
- Query the **VLM/LLM only on key events or macro-steps** (e.g., episode start, task completion/failure, stuck/hazard trigger, or every $N$ macro-ticks) rather than every game tick.

- **Enforce Determinism & Grounded Rollouts:**
- Use fixed seeds, deterministic world resets, and explicit reward verifiers so policy updates (GRPO, RLOO, PPO, or SFT) compare rollouts cleanly rather than confusing world RNG with policy quality.
- Prevent privileged leakage in demonstration/SFT data: train policies only on information actually visible or legitimately queried from the agent's state, not omniscient server coordinates.

- **Tune LM Studio for Low Latency & Zero Thrashing:**
- **Match quantization & context to VRAM:** Use quantized models (such as 4-bit GGUF on llama.cpp or MLX on Apple Silicon) sized so model weights + KV cache fit comfortably in VRAM/unified memory without spilling into slow system RAM.
- **Keep context lean:** Cap context length to what your trajectory/observation window actually needs—oversized context windows bloat KV cache memory and slow prefill on every VLM frame.
- **Separate workloads if hardware allows:** Running a fast VLM for perception/action selection and a dedicated LLM (or larger reasoning model) for planning/post-episode reflection avoids constant model-swap reloads.
- **Use structured outputs:** Constrain VLM/LLM responses to strict JSON/schema action calls (e.g., `{"action": "mine", "target": "oak_log", "count": 5}`) so your harness never chokes on prose parsing.

- **Protect Baritone During RL Runs:**
- Set sensible timeouts, max path distance, and `allowBreak` / `allowPlace` flags per task so an agent doesn't dig straight down into lava or loop infinitely on unreachable blocks.
- Expose a clean **abort/interrupt** primitive so the VLM/LLM can immediately preempt Baritone if a creeper appears or health drops.

---

## 3. Optional Enhancements (For Scale, Speed & Polish)

- **Headless / Multi-Instance Scaling:** Run multiple isolated Minecraft instances + ports/environments in parallel to collect rollouts faster—provided your GPU/CPU/RAM budget can sustain both the instances and LM Studio inference concurrency.
- **Two-Tier Model Routing:** Use a smaller, fast VLM for real-time step decisions and route hard planning/debugging/reward-shaping tasks to a stronger LLM (local or API).
- **Episodic Memory & Skill Library:** Store verified sub-routines (e.g., _craft wooden pickaxe_, _pillar up safely_, _smelt iron_) and failure reflections so the agent improves across episodes even between weight updates.
- **GUI / Telemetry Helpers:** Tools like in-game Baritone control panels, frame/reward loggers, and trajectory replay viewers make debugging stuck states dramatically faster during development (disable heavy rendering/overlays during throughput runs).
- **Imitation Warm-Start (SFT / Behavior Cloning):** Seed VLM/LLM policies with clean, non-cheating trajectories before running online RL to cut early exploration waste.

---

## 4. Quick Reference Matrix

| Layer                 | Role                       | Best-Practice Approach                                                                        |
| --------------------- | -------------------------- | --------------------------------------------------------------------------------------------- |
| **Game & Mod Loader** | Simulation + hooks         | Fabric or NeoForge with deterministic resets and structured state/frame export                |
| **Baritone**          | Low-level pathing & mining | Version-matched build wrapped as interruptible macro-actions with safety bounds               |
| **LM Studio**         | Local VLM & LLM server     | OpenAI-compatible local server, right-sized quantization + tight context, JSON action schemas |
| **RL Harness**        | Policy loop & verification | Seed-consistent episodes, shared-state/group comparisons, macro-step decision cadence         |

If you share your **GPU/VRAM (or unified memory)**, **target Minecraft version**, and whether you want **live inference/agents** or **RL weight fine-tuning**, I can map out a concrete model and stack configuration for your hardware.

---

Here is a hardware breakdown from your **HWiNFO64** report (`DESKTOP-36JUF5M`) and what it means for running a **Minecraft RL + Baritone + LM Studio (VLM/LLM)** setup:

## System Hardware Summary

- **OS & Security:** Windows 11 Pro Build `26300.10075` (26H2), UEFI + Secure Boot + HVCI enabled, with Microsoft Hyper-V active (note HWiNFO's virtual machine/hypervisor warning on sensor/hardware readings)
- **CPU:** AMD Ryzen 5 3600 (6 cores / 12 threads, Zen 2 / Matisse, 7 nm, 65 W TDP / 88 W PPT, boosting up to 4200 MHz)
- **Motherboard & BIOS:** ASUS ROG STRIX B450-F GAMING II (AMD B450 chipset, PCIe 3.0), BIOS version `5404` (03/18/2024), Hardware TPM 2.0
- **RAM:** 32 GB DDR4 (2x16 GB Corsair `CMK32GX4M2E3200C16` in `DIMM_A2` and `DIMM_B2`, dual-channel, XMP active at 3200 MT/s / 1600 MHz, 16-20-20-38)
- **GPU:** MSI GeForce RTX 3070 GAMING Z TRIO LHR (GA104-302, 8 GB GDDR6 Samsung, 5888 shaders / 184 Tensor cores, 240 W rated / 250 W max power limit, Resizable BAR enabled at 8 GB, GeForce driver `621.24` from 07-Nov-2026)
- **Storage:** Samsung SSD 980 1 TB NVMe (`C:`, PCIe 3.0 x4, DRAM-less with 64 MB HMB enabled, 37 °C, 98% health)
- **Network & Displays:** Intel I211AT 1 Gbps Ethernet; dual 1080p monitors (`QWERTZY T240` and `AOC G2460`)

---

## Practical Fit & Tuning for Minecraft RL + LM Studio + Baritone

- **8 GB VRAM Is Your Primary Constraint:**
- Running Minecraft + Baritone + a Vision-Language Model (VLM) in LM Studio all on the **RTX 3070 (8 GB)** means VRAM contention will hit fast if you load a large VLM or keep a wide KV cache/image resolution.
- Favor compact, well-quantized models (e.g., 4-bit GGUF) that leave headroom in VRAM for Minecraft/OpenGL/CUDA buffers, or offload/split tasks cleanly rather than letting weights spill into system RAM.

- **6-Core CPU Limits Heavy Parallelism:**
- The **Ryzen 5 3600** (6c/12t) handles a single Minecraft client + Baritone + Python RL harness well, especially if you keep view/simulation distance reasonable and avoid running many simultaneous Minecraft instances on the same machine.
- Keep background CPU load light during rollouts and note that Hyper-V/WSL2 overhead can interact with virtualization/container workflows.

- **32 GB DDR4-3200 & NVMe SSD Are Solid:**
- 32 GB at 3200 MT/s dual-channel gives plenty of breathing room for OS, JVM heap, Python/RL buffers, and world/model assets, while the Samsung 980 1 TB NVMe keeps world resets, mods, and model loads fast.

---

## One Quick Check on PCIe Link Speed

- In the report, the RTX 3070 (`PCIEX16_1`) shows `PCIe v4.0 x16 (16.0 GT/s) @ x16 (2.5 GT/s)`—because the B450 board runs PCIe 3.0 max and the card was likely idling at PCIe 1.1 link speed (`2.5 GT/s`) at scan time, which is normal under light load, though you can verify it climbs to `8.0 GT/s` (PCIe 3.0) under 3D/compute load.

How do you plan to split the workload on this rig—running **Minecraft + Baritone + a local VLM** together on this PC, or offloading heavier LLM/RL training elsewhere?

---

Here is the concrete **Minecraft RL + LM Studio (VLM & LLM) + Baritone** stack and implementation tailored specifically to `DESKTOP-36JUF5M` (**RTX 3070 8 GB**, **Ryzen 5 3600 6c/12t**, **32 GB DDR4-3200**, **Samsung 980 1 TB NVMe**, **Windows 11 Pro 26H2**):

Because the **RTX 3070 has 8 GB of VRAM**, running Minecraft + Baritone + a local VLM/LLM on this single box requires strict VRAM budgeting (`~7.2–7.8 GB` usable VRAM budget), short/controlled context windows, and event-driven VLM/LLM calls rather than per-tick inference.

---

## 1. Decided Hardware-Matched Stack

- **Minecraft Client & Mod Loader:** **Fabric** on a pinned single-player/local-server version (e.g., `1.21.x` or `1.20.1` LTS depending on your exact mod/RL harness compatibility), with low view/simulation distance (`6–8` chunks) and reduced graphics settings so Minecraft + OpenGL/CUDA stay lean in VRAM.
- **Low-Level Executor:** **Baritone** (matching your Fabric/Minecraft version) wrapped behind deterministic macro-actions (`goto`, `mine`, `follow`, `stop`) with hard step timeouts and safety bounds.
- **Local Inference Engine:** **LM Studio** running its local OpenAI-compatible server (`http://localhost:1234`), using `Q4_K_M` GGUF models so weights + KV cache stay resident in GPU VRAM without spilling into system RAM.
- **Vision / Multimodal VLM:** A compact vision model in the `4B–9B` `Q4_K_M` class (such as `GLM-4.6V-Flash` or `Gemma 4 E4B` / `Qwen3.5` vision/text variants depending on your LM Studio catalog) with **capped context (`4K–8K`)** and **downscaled HUD/viewport crops** (e.g., `512x512` or `768x768`) so vision tokens do not blow out KV cache or spill layers to RAM.
- **Planner / Reasoning LLM:** A `~8B–9B` `Q4_K_M` model (such as `Qwen3.5-9B` or `Ornith 1.0 9B`) for task decomposition, subgoal planning, and post-episode failure analysis—unloading or swapping cleanly rather than holding two large models in 8 GB VRAM at once.

- **RL & Agent Harness (Python):** A local Python loop (`Gymnasium` / custom rollout runner + structured JSON schema output) that:

1. Resets a fixed/controlled seed or deterministic test scenario on the **Samsung 980 1 TB NVMe**.
2. Executes **Baritone** macro-actions for movement/mining/pathing.
3. Calls **LM Studio** only at decision checkpoints (new subgoal, Baritone completion/stall, hazard/low-health alert, or episode end).
4. Computes deterministic verifier rewards (inventory counts, position/objective checks, time/stall penalties) and runs **SFT warm-start** before **GRPO / RLOO / PPO** policy updates.

---

## 2. Step-by-Step Implementation on `DESKTOP-36JUF5M`

1. **Lock Down OS & GPU Baseline:** Windows 11 + RTX 3070 (8 GB).
   Close heavy background apps and browser tabs before long rollout/training runs so Windows 11 26H2 and Hyper-V/WSL2 background services do not starve system RAM or VRAM. Keep Minecraft windowed or borderless at a modest resolution (e.g., `1280x720`) with V-Sync/FPS caps so GPU memory and shader overhead stay predictable.
   _Verification:_ Task Manager shows steady free RAM before launch and RTX 3070 idle/baseline VRAM usage is low.

2. **Install Fabric + Baritone + State/Action Bridge:** Deterministic Low-Level Control.
   Set up a clean Fabric instance with **Baritone** and a lightweight bridge (mod or local socket/HTTP/WebSocket bridge) that exposes current state (`pos`, `health`, `food`, `inventory`, `baritone_status`) and accepts macro-commands (`mine_block`, `goto_pos`, `stop`, `use_slot`). Configure Baritone timeouts and block-breaking/placing guardrails so episodes fail fast instead of looping indefinitely.
   _Verification:_ Sending a test `goto` or `mine` command from Python moves the player in Minecraft and returns completion or timeout status cleanly.

3. **Configure LM Studio Server & VRAM-Safe Model Profiles:** localhost:1234.
   Load a `Q4_K_M` model in LM Studio with GPU offload maximized and context length set conservatively (`4096`–`8192` tokens first, raising only if VRAM headroom permits). Start the local server on `http://localhost:1234` and enforce strict JSON action outputs in your system/user prompt so action parsing never fails.
   _Verification:_ A test POST to `http://localhost:1234/v1/chat/completions` returns valid JSON tool/action output without layer-spill slowdown.

4. **Build the Macro-Step RL Harness & Reward Verifier:** Python + Deterministic Resets.
   Implement a single-instance Python environment loop first (avoiding multi-Minecraft parallelism on a 6-core Ryzen 5 3600 + 8 GB GPU until single-instance throughput is profiled). Log every macro-step (`observation`, `vlm/llm_prompt`, `parsed_action`, `baritone_outcome`, `verifier_reward`) to disk on the NVMe drive.
   _Verification:_ A full episode runs from world reset through multiple Baritone macro-steps and writes a complete trajectory + verifier reward log.

5. **Warm-Start with SFT, Then Run RL:** Eliminate Early Randomness.
   Collect clean successful trajectories (or scripted/demonstration rollouts) for narrow tasks first (e.g., _gather 5 oak logs_, _craft crafting table & wooden pickaxe_, _reach target coordinates_). Run supervised fine-tuning (SFT) or few-shot/structured prompting baseline checks first, then run RL (GRPO/RLOO/PPO) against deterministic verifiers.
   _Verification:_ Task success rate and average steps-to-completion improve across checkpoints on held-out seeds without reward hacking.

---

## 3. Optional Upgrades & Guardrails

- **Optional Multi-PC Offload:** If you use another local machine (such as a higher-VRAM desktop on your LAN), point the Python harness's `LM_STUDIO_BASE_URL` to that host over Ethernet so the RTX 3070 focuses purely on Minecraft + RL/training (or vice versa).
- **Optional Two-Stage Routing:** Use a fast vision model only when visual state matters (hazards, alignment, visual verification) and text/state JSON for routine planning to cut inference latency.
- **Key Guardrail:** Never let the agent train on hidden world data if you want generalizable vision/state behavior, and always keep deterministic world resets + hard wall-clock/step caps per episode.
