from __future__ import annotations

import json
import time
from pathlib import Path
from typing import Any


class TrajectoryWriter:
    def __init__(self, output_dir: str | Path, episode_id: str) -> None:
        self.output_dir = Path(output_dir)
        self.episode_id = episode_id
        self.steps: list[dict[str, Any]] = []

    def add(self, step: int, state: dict[str, Any], action: Any,
            reward: float, terminated: bool, truncated: bool,
            vlm: dict[str, Any] | None = None) -> None:
        self.steps.append({
            "step": step,
            "timestamp": time.time(),
            "state": state,
            "action": action,
            "reward": reward,
            "terminated": terminated,
            "truncated": truncated,
            "vlm": vlm,
        })

    def save(self, result: dict[str, Any] | None = None) -> Path:
        self.output_dir.mkdir(parents=True, exist_ok=True)
        path = self.output_dir / f"{self.episode_id}.json"
        path.write_text(json.dumps({
            "episode": self.episode_id,
            "result": result or {},
            "steps": self.steps,
        }, indent=2), encoding="utf-8")
        return path
