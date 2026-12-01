# Local Minecraft Mod Automation Harness

> [!NOTE]
> **Status, reviewed 2026-12-01.** Design reference with runnable snippets for a local, dev-only QA setup.
> These scripts are **not yet packaged** in this repository: see backlog items H-01–H-04 in
> [TODO.md](../TODO.md). Run everything against dev or single-player worlds only, and bind every service
> to `127.0.0.1`.
> `frame_recorder` is the `FrameRecorder` / `frames_to_mp4` code in [texture-qa-pipeline.md](texture-qa-pipeline.md).
> The bridge endpoints are specified in [BLUEPRINT.md](../BLUEPRINT.md).

**Series:** [overview](README.md) · [guide](asset-generation-guide.md) · [texture automation](texture-qa-automation-pipeline.md) · [texture QA pipeline](texture-qa-pipeline.md) · [automation harness](automation-harness.md)

Here are the final three pieces completing your local Minecraft mod automation harness: **automatic failure recording triggered by log errors or bridge anomalies**, a **full Baritone + FrameRecorder + LM Studio VLM smoke-test runner**, and a **Gymnasium RL environment** built on the same `/state` and `/command` bridge.

---

## 1. Trigger QA on Log Error (`LogErrorWatchdog`)

Watches `logs/latest.log` (or error lines returned by your `/state` bridge endpoint), flushes the rolling `FrameRecorder` ring buffer when an `ERROR` / uncaught exception / mod crash signature appears, stitches an MP4 clip with `ffmpeg`, and sends key failure frames to LM Studio's VLM for automated root-cause triage:

```python
import base64
import json
import re
import time
from pathlib import Path
import requests
from openai import OpenAI

# Assumes FrameRecorder and frames_to_mp4 from the previous step are available
from frame_recorder import FrameRecorder, frames_to_mp4

client = OpenAI(base_url="http://127.0.0.1:1234/v1", api_key="lm-studio")

ERROR_PATTERN = re.compile(
    r"(\[Server thread/ERROR\]|\[Render thread/ERROR\]|Exception in thread|Caused by:|NullPointerException|ConcurrentModificationException)",
    re.IGNORECASE,
)

TRIAGE_SCHEMA = {
    "type": "json_schema",
    "json_schema": {
        "name": "crash_triage",
        "strict": True,
        "schema": {
            "type": "object",
            "properties": {
                "suspected_cause": {"type": "string"},
                "visual_clues": {"type": "array", "items": {"type": "string"}},
                "next_check": {"type": "string"},
            },
            "required": ["suspected_cause", "visual_clues", "next_check"],
            "additionalProperties": False,
        },
    },
}

class LogErrorWatchdog:
    def __init__(self, log_path: Path, recorder: FrameRecorder, out_root: Path, vlm_model: str = "loaded-vlm-identifier"):
        self.log_path = log_path
        self.recorder = recorder
        self.out_root = out_root
        self.vlm_model = vlm_model
        self._offset = log_path.stat().st_size if log_path.exists() else 0
        self._incident_idx = 0

    def poll_and_triage(self) -> dict | None:
        if not self.log_path.exists():
            return None

        size = self.log_path.stat().st_size
        if size < self._offset:
            # Log rotated or truncated on world/game restart
            self._offset = 0

        if size == self._offset:
            return None

        with self.log_path.open("r", encoding="utf-8", errors="replace") as fh:
            fh.seek(self._offset)
            chunk = fh.read()
            self._offset = fh.tell()

        if not ERROR_PATTERN.search(chunk):
            return None

        self._incident_idx += 1
        inc_dir = self.out_root / f"incident_{self._incident_idx:03d}_{int(time.time())}"
        fail_frames_dir = inc_dir / "frames"
        saved_frames = self.recorder.flush_ring_to_dir(fail_frames_dir)

        mp4_path = inc_dir / "failure_replay.mp4"
        if saved_frames:
            frames_to_mp4(str(fail_frames_dir / "fail_%04d.png"), mp4_path, fps=self.recorder.fps)

        # Sample up to 4 frames evenly across the failure window for VLM inspection
        sample_frames = saved_frames[:: max(1, len(saved_frames) // 4)][:4]
        user_content = [
            {
                "type": "text",
                "text": (
                    "A Minecraft mod error occurred during testing. Correlate the log snippet with "
                    "the captured frames and identify the likely cause and next verification step.\n\n"
                    f"Log excerpt:\n{chunk[-2500:]}"
                ),
            }
        ]
        for fp in sample_frames:
            b64 = base64.b64encode(fp.read_bytes()).decode("ascii")
            user_content.append({"type": "image_url", "image_url": {"url": f"data:image/png;base64,{b64}"}})

        resp = client.chat.completions.create(
            model=self.vlm_model,
            response_format=TRIAGE_SCHEMA,
            messages=[
                {"role": "system", "content": "You diagnose Minecraft mod runtime errors using logs and screenshots."},
                {"role": "user", "content": user_content},
            ],
        )

        report = json.loads(resp.choices[0].message.content)
        report["clip_path"] = str(mp4_path)
        (inc_dir / "triage.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
        return report

```

---

## 2. Baritone + FrameRecorder + LM Studio VLM Test Loop

Combines structured VLM decisions (`mod_qa_step`), Baritone commands, rolling frame capture, and automatic incident triage in a single smoke-test runner:

```python
import json
import time
from pathlib import Path
import requests
from openai import OpenAI

from frame_recorder import FrameRecorder, frames_to_mp4
from log_watchdog import LogErrorWatchdog

MC_BRIDGE = "http://127.0.0.1:8765"
client = OpenAI(base_url="http://127.0.0.1:1234/v1", api_key="lm-studio")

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

def run_baritone_vlm_smoke_test(
    goal: str,
    log_path: Path,
    run_dir: Path,
    vlm_model: str = "loaded-vlm-identifier",
    max_steps: int = 20,
    step_wait_sec: float = 2.5,
    capture_hz: float = 5.0,
):
    run_dir.mkdir(parents=True, exist_ok=True)
    recorder = FrameRecorder(out_dir=run_dir / "all_frames", fps=int(capture_hz), ring_seconds=15)
    watchdog = LogErrorWatchdog(log_path=log_path, recorder=recorder, out_root=run_dir / "incidents", vlm_model=vlm_model)

    history = []
    for step in range(max_steps):
        state = requests.get(f"{MC_BRIDGE}/state", timeout=5).json()
        latest_frame_path = recorder.capture_once(keep_on_disk=True)

        triage = watchdog.poll_and_triage()
        if triage:
            print(f"[Step {step}] Log error detected -> {triage['suspected_cause']} (clip: {triage['clip_path']})")
            break

        import base64
        img_b64 = base64.b64encode(latest_frame_path.read_bytes()).decode("ascii")

        resp = client.chat.completions.create(
            model=vlm_model,
            response_format=TEST_SCHEMA,
            messages=[
                {
                    "role": "system",
                    "content": (
                        "You are a Minecraft mod QA tester driving Baritone. "
                        "Check for missing textures, broken GUIs, z-fighting, or blocked navigation. "
                        "Emit only valid Baritone commands (e.g. '#goto x y z', '#mine modid:block', '#stop')."
                    ),
                },
                {
                    "role": "user",
                    "content": [
                        {
                            "type": "text",
                            "text": f"Goal: {goal}\nStep: {step}/{max_steps}\nState: {json.dumps(state)}",
                        },
                        {"type": "image_url", "image_url": {"url": f"data:image/png;base64,{img_b64}"}},
                    ],
                },
            ],
        )

        decision = json.loads(resp.choices[0].message.content)
        decision["step"] = step
        history.append(decision)
        print(f"[Step {step}] status={decision['status']} cmd='{decision['next_baritone_cmd']}' bugs={decision['visual_bugs']}")

        if decision["visual_bugs"] or decision["status"] in ("passed", "failed"):
            requests.post(f"{MC_BRIDGE}/command", json={"baritone": "#stop"}, timeout=5)
            break

        if decision["next_baritone_cmd"]:
            requests.post(f"{MC_BRIDGE}/command", json={"baritone": decision["next_baritone_cmd"]}, timeout=5)

        # Sample frames between VLM decisions so FFmpeg and the log watchdog have smooth coverage
        elapsed = 0.0
        sample_dt = 1.0 / capture_hz
        while elapsed < step_wait_sec:
            time.sleep(sample_dt)
            elapsed += sample_dt
            recorder.capture_once(keep_on_disk=True)
            if watchdog.poll_and_triage():
                break

    frames_to_mp4(str(run_dir / "all_frames" / "frame_%05d.png"), run_dir / "smoke_test.mp4", fps=int(capture_hz))
    (run_dir / "qa_history.json").write_text(json.dumps(history, indent=2), encoding="utf-8")
    return history

```

---

## 3. Gymnasium RL Environment (`MinecraftBaritoneEnv`)

Wraps `/state`, `/command`, and a fast `/reset` endpoint into a standard `gymnasium.Env` so you can train PPO/DQN/SAC policies with `stable-baselines3` or `cleanrl` using compact numerical observations and Baritone macro-actions:

```python
import time
import gymnasium as gym
import numpy as np
import requests
from gymnasium import spaces

class MinecraftBaritoneEnv(gym.Env):
    metadata = {"render_modes": ["human"]}

    def __init__(
        self,
        bridge_url: str = "http://127.0.0.1:8765",
        target_item_id: str = "yourmod:refined_shard",
        macro_commands: list[str] | None = None,
        step_duration_sec: float = 1.0,
        max_episode_steps: int = 120,
    ):
        super().__init__()
        self.bridge_url = bridge_url
        self.target_item_id = target_item_id
        self.macro_commands = macro_commands or [
            "#stop",
            "#explore",
            "#mine yourmod:raw_shard_ore",
            "#goto ~10 ~ ~",
            "#goto ~-10 ~ ~",
        ]
        self.step_duration_sec = step_duration_sec
        self.max_episode_steps = max_episode_steps
        self._step_count = 0
        self._prev_target_count = 0
        self._prev_hp = 20.0

        # Discrete macro-action over Baritone commands
        self.action_space = spaces.Discrete(len(self.macro_commands))

        # Compact state vector:
        # [x/1000, y/256, z/1000, hp/20, hunger/20, is_pathing, target_count/64, error_count]
        self.observation_space = spaces.Box(
            low=-50.0, high=50.0, shape=(8,), dtype=np.float32
        )

    def _get_state(self) -> dict:
        resp = requests.get(f"{self.bridge_url}/state", timeout=5)
        resp.raise_for_status()
        return resp.json()

    def _encode_obs(self, state: dict) -> np.ndarray:
        pos = state.get("pos", [0.0, 64.0, 0.0])
        inv = state.get("inventory", {})
        target_count = float(inv.get(self.target_item_id, 0))
        hp = float(state.get("health", 20.0))
        hunger = float(state.get("hunger", 20))
        is_pathing = 1.0 if state.get("baritone_pathing", False) else 0.0
        err_count = float(len(state.get("recent_errors", [])))

        return np.array(
            [
                pos[0] / 1000.0,
                pos[1] / 256.0,
                pos[2] / 1000.0,
                hp / 20.0,
                hunger / 20.0,
                is_pathing,
                target_count / 64.0,
                err_count,
            ],
            dtype=np.float32,
        )

    def reset(self, seed=None, options=None):
        super().reset(seed=seed)
        self._step_count = 0

        # Requires a /reset endpoint on your Java bridge that teleports/restores test state quickly
        requests.post(f"{self.bridge_url}/reset", json={"seed": seed}, timeout=10).raise_for_status()
        time.sleep(0.2)

        state = self._get_state()
        self._prev_target_count = int(state.get("inventory", {}).get(self.target_item_id, 0))
        self._prev_hp = float(state.get("health", 20.0))
        return self._encode_obs(state), {"raw_state": state}

    def step(self, action: int):
        self._step_count += 1
        cmd = self.macro_commands[int(action)]
        requests.post(f"{self.bridge_url}/command", json={"baritone": cmd}, timeout=5).raise_for_status()

        time.sleep(self.step_duration_sec)
        state = self._get_state()
        obs = self._encode_obs(state)

        hp = float(state.get("health", 20.0))
        target_count = int(state.get("inventory", {}).get(self.target_item_id, 0))
        errors = state.get("recent_errors", [])

        # Reward shaping: item gain, damage penalty, death/error penalties, tiny step cost
        item_delta = target_count - self._prev_target_count
        hp_delta = hp - self._prev_hp
        reward = (10.0 * item_delta) + (0.2 * hp_delta) - 0.02

        terminated = False
        if hp <= 0.0:
            reward -= 15.0
            terminated = True
        if errors:
            reward -= 25.0
            terminated = True

        truncated = self._step_count >= self.max_episode_steps

        self._prev_target_count = target_count
        self._prev_hp = hp

        info = {"cmd": cmd, "target_count": target_count, "errors": errors}
        return obs, float(reward), terminated, truncated, info

```

---

## Quick Tip for Your Java `/reset` Endpoint

To keep RL episode resets fast without restarting Minecraft:

- Execute `/kill @s` or teleport to a fixed staging pad (`/tp @s 0 80 0`), clear or refill target blocks/inventory via `/clear` and `/fill`, and call `BaritoneAPI.getProvider().getPrimaryBaritone().getPathingBehavior().cancelEverything()` so stale pathing goals never leak into the next episode.
