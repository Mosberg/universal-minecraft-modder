# Blueprint: Automated In-Game Smoke Tests (Baritone + Local VLM), Expandable to RL

> **Status, verified 2026-12-01.** Baritone **1.20.0** targets Minecraft **26.3**, 1.19.0 targets 26.2 and
> 1.11.3 targets 1.21/1.21.1. Each release ships Fabric, Forge and NeoForge jars and is licensed
> LGPL-3.0. The [Baritone releases page](https://github.com/cabaletta/baritone/releases) lists the rest.
> This is a design blueprint. Its code is a starting point and has not been run against every loader.

A reference design for testing a mod **in the running game**, automatically. It has three parts:

1. A small **Java bridge** inside a dev-only client entrypoint. It exposes the game state, screenshots
   and commands over HTTP on localhost.
2. A **Python orchestrator** that drives Baritone and asks a local vision-language model (VLM), served
   by LM Studio, to spot visual bugs.
3. The same bridge can later be wrapped as a **Gymnasium environment** for reinforcement learning.

It complements the cheaper checks the toolkit already has: `umm validate`, `gradlew build`, GameTests
and `umm_logs`. Use it only after those pass.

## Boundaries

- **Dev and single-player only.** Baritone and the bridge automate the client. Never run them on
  public or third-party servers. That breaks server rules and anti-cheat policies.
- **Localhost only.** Bind the HTTP server to `127.0.0.1`. Never use `0.0.0.0`. Register it only in
  development, for example when `FabricLoader.getInstance().isDevelopmentEnvironment()` is true or
  NeoForge is not in production.
- **No new dependencies in release jars.** Keep the bridge in a dev source set or behind a dev-only
  entrypoint. Baritone is LGPL-3.0, so depend on it as a separate runtime mod and do not shade it.

## 1. Recommended stack and defaults

| Decision | Default | Notes |
| --- | --- | --- |
| Minecraft and loader | 26.3 on Fabric or NeoForge (1.21.1 for legacy) | Pick the Baritone release that matches your Minecraft version (see the status note above). |
| Bridge | Java HTTP server (`com.sun.net.httpserver.HttpServer`, part of the JDK) with a Python orchestrator | Baritone and Minecraft calls stay native in Java. Python handles the VLM and RL. |
| VLM | LM Studio on `localhost:1234` (OpenAI-compatible API) with a vision model | Use structured output (`response_format` with a JSON schema) so every reply is valid JSON. |
| First goal | Automated VLM + Baritone smoke tests | Useful right away. The same bridge becomes the RL `env.step()` later. |

## 2. Java bridge (dev-only client entrypoint)

Start `HttpServer.create(new InetSocketAddress("127.0.0.1", 8765), 0)` from the client entrypoint
(Fabric `ClientModInitializer`, or a NeoForge `@Mod(dist = Dist.CLIENT)` class). Every handler that
touches the game must hop to the client thread with `Minecraft.getInstance().execute(...)` and wait
for the result with a `CompletableFuture`.

| Endpoint | Method | Returns or does |
| --- | --- | --- |
| `/state` | GET | JSON: player position, health, hunger, held item, nearby block entities of your mod, Baritone `getPathingBehavior().isPathing()`, and recent `WARN`/`ERROR` log lines (via a Log4j appender) |
| `/screenshot` | GET | `{ "image_base64": "…" }`: the framebuffer captured on the render thread and encoded as PNG |
| `/command` | POST | `{ "baritone": "#goto 100 64 -50" }` runs through `BaritoneAPI.getProvider().getPrimaryBaritone().getCommandManager().execute(cmd)`. `{ "mc_command": "tp @s 0 80 0" }` sends a chat command. |
| `/reset` | POST | Optional, for RL: teleport the player and reload the test structure |

> **Check the screenshot API against your Minecraft version.** The capture helpers
> (`Screenshot.takeScreenshot(…)` and `NativeImage`) changed alongside the Blaze3D and Vulkan work in
> 26.x. Confirm the method signatures in your pinned version, which is unobfuscated on 26.1+.

## 3. Python orchestrator (Baritone + LM Studio VLM)

Start LM Studio's server with a vision-capable model loaded (`lms server start --port 1234`), then run
the loop below. It needs `pip install openai requests`.

```python
import json
import time

import requests
from openai import OpenAI

MC_BRIDGE = "http://127.0.0.1:8765"
TIMEOUT = 30  # seconds; never block forever on the game
client = OpenAI(base_url="http://localhost:1234/v1", api_key="lm-studio")

TEST_SCHEMA = {
    "type": "json_schema",
    "json_schema": {
        "name": "mod_qa_step",
        "strict": True,
        "schema": {
            "type": "object",
            "properties": {
                "visual_bugs": {"type": "array", "items": {"type": "string"}},
                "status": {"type": "string", "enum": ["in_progress", "passed", "failed"]},
                "next_baritone_cmd": {"type": "string"},
                "reasoning": {"type": "string"},
            },
            "required": ["visual_bugs", "status", "next_baritone_cmd", "reasoning"],
            "additionalProperties": False,
        },
    },
}


def run_smoke_test(goal: str, model: str, max_steps: int = 15) -> dict:
    """Drive Baritone toward `goal`, asking the VLM to judge each step. Returns the last decision."""
    decision: dict = {}
    for step in range(max_steps):
        state = requests.get(f"{MC_BRIDGE}/state", timeout=TIMEOUT).json()
        img_b64 = requests.get(f"{MC_BRIDGE}/screenshot", timeout=TIMEOUT).json()["image_base64"]

        resp = client.chat.completions.create(
            model=model,  # the identifier LM Studio shows for the loaded vision model
            response_format=TEST_SCHEMA,
            messages=[
                {
                    "role": "system",
                    "content": (
                        "You are a Minecraft mod QA agent controlling Baritone. Inspect the screenshot and "
                        "state for missing textures, broken GUIs or log errors, then give the next Baritone "
                        "command (e.g. '#goto x y z', '#mine modid:ore', '#stop')."
                    ),
                },
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": f"Goal: {goal}\nState: {json.dumps(state)}"},
                        {"type": "image_url", "image_url": {"url": f"data:image/png;base64,{img_b64}"}},
                    ],
                },
            ],
        )

        decision = json.loads(resp.choices[0].message.content)
        print(f"[step {step}] {decision['status']}: {decision['reasoning']}")

        if decision["visual_bugs"] or decision["status"] in ("passed", "failed"):
            break
        if decision["next_baritone_cmd"]:
            requests.post(f"{MC_BRIDGE}/command", json={"baritone": decision["next_baritone_cmd"]}, timeout=TIMEOUT)
        time.sleep(2.5)  # give Baritone time to path and act before the next check
    return decision
```

Treat the VLM's verdict as a lead, not proof. Confirm reported bugs in the log (`umm_logs`) or with a
GameTest before you act on them.

## 4. Extending the bridge to RL training

Once `/state` and `/command` work, wrapping them in a Gymnasium environment takes little code:

- **Actions:** map `Discrete(N)` to parameterised Baritone macros, for example
  `0 → #goto <nearest machine>`, `1 → interact with the target block`, `2 → #mine modid:target_block`,
  `3 → #stop`.
- **Reset:** `/reset` teleports the player and reloads a structure block, so episodes restart in under
  a second without relaunching the client.
- **Speed:** skip screenshots and VLM calls during rollouts and read only `/state`, so steps run at
  5–20 Hz.
- **Training:** use `gymnasium` and `stable-baselines3` on the Python side.

## Related

- [TESTING.md](TESTING.md): where this fits in the testing order, and the architecture and RL guidance.
- Skills: [crash-debugging](../skills/crash-debugging/SKILL.md),
  [content-and-datagen](../skills/content-and-datagen/SKILL.md) (GameTests come first).
- The open-source catalog entry for Baritone is in [OPENSOURCE.md](OPENSOURCE.md).
