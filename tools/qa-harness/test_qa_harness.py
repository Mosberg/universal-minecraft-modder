import base64
import json
import tempfile
import unittest
from pathlib import Path
from gymnasium.utils.env_checker import check_env

from umm_qa.frame_recorder import FrameRecorder
from umm_qa.log_watchdog import LogErrorWatchdog
from umm_qa.smoke import HttpBridge, run_smoke
from umm_qa.gym_environment import MinecraftBaritoneEnv
from umm_qa.assets import strip_stack
from umm_qa.verifier import EpisodeVerifier
from umm_qa.trajectory import TrajectoryWriter


class FakeBridge(HttpBridge):
    def __init__(self) -> None:
        super().__init__()
        self.steps = 0

    def get_json(self, path: str) -> dict:
        self.steps += 1
        if path == "/state":
            return {"goal": "north", "arrived": self.steps >= 2}
        return {}

    def post_json(self, path: str, payload: dict) -> dict:
        return {"ok": True}


class QaHarnessTests(unittest.TestCase):
    def test_smoke_passes_against_fake_bridge(self) -> None:
        result = run_smoke(FakeBridge(), "north", 5)
        self.assertEqual(result["status"], "passed")

    def test_log_watchdog_finds_errors(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            log = Path(tmp) / "latest.log"
            log.write_text("INFO startup\nERROR crash here\n", encoding="utf-8")
            matches = LogErrorWatchdog().check(log)
            self.assertEqual(len(matches), 1)

    def test_frame_recorder_writes_frame_and_state(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            recorder = FrameRecorder(tmp)
            frame = recorder.record({"health": 20}, base64.b64encode(b"png").decode("ascii"), 1)
            self.assertTrue(frame.exists())
            self.assertTrue((Path(tmp) / "frame-0001.json").exists())

    def test_fake_gym_environment_contract(self) -> None:
        env = MinecraftBaritoneEnv(FakeBridge(), "north")
        state, reward, done, truncated, info = env.step(0)
        self.assertEqual(state.shape, (5,))
        self.assertIsInstance(reward, float)
        self.assertIsInstance(done, bool)
        self.assertEqual(info, {"reason": ""})
        check_env(env, skip_render_check=True)

    def test_verifier_reaches_goal(self) -> None:
        verifier = EpisodeVerifier((2.0, 2.0))
        reward, done, reason = verifier.reward({
            "position": {"x": 2.0, "z": 2.0},
            "health": 20.0,
            "hunger": 20.0,
        }, 1)
        self.assertTrue(done)
        self.assertEqual(reason, "goal reached")
        self.assertGreater(reward, 0.0)

    def test_trajectory_writer_saves_replay(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            writer = TrajectoryWriter(tmp, "episode-1")
            writer.add(1, {"health": 20.0}, {"action": "wait"}, -0.05, False, False)
            path = writer.save({"success": True})
            saved = json.loads(path.read_text(encoding="utf-8"))
            self.assertEqual(saved["episode"], "episode-1")
            self.assertEqual(saved["steps"][0]["step"], 1)
