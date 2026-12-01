from __future__ import annotations

import base64
import json
import time
from pathlib import Path
from typing import Callable


class FrameRecorder:
    def __init__(self, output_dir: str | Path, timeout: float = 30.0) -> None:
        self.output_dir = Path(output_dir)
        self.timeout = timeout

    def record(self, state: dict, screenshot_b64: str, step: int) -> Path:
        self.output_dir.mkdir(parents=True, exist_ok=True)
        frame = self.output_dir / f"frame-{step:04d}.png"
        frame.write_bytes(base64.b64decode(screenshot_b64, validate=True))
        (self.output_dir / f"frame-{step:04d}.json").write_text(
            json.dumps({"step": step, "timestamp": time.time(), "state": state}, indent=2),
            encoding="utf-8",
        )
        return frame

    def from_bridge(self, state_getter: Callable[[], dict], screenshot_getter: Callable[[], str], step: int) -> Path:
        return self.record(state_getter(), screenshot_getter(), step)
