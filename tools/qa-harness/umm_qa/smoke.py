from __future__ import annotations

import json
import urllib.request
from typing import Any


class HttpBridge:
    def __init__(self, base_url: str = "http://127.0.0.1:8765", timeout: float = 30.0) -> None:
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout

    def get_json(self, path: str) -> dict[str, Any]:
        request = urllib.request.Request(f"{self.base_url}{path}", method="GET")
        with urllib.request.urlopen(request, timeout=self.timeout) as response:
            return json.loads(response.read().decode("utf-8"))

    def post_json(self, path: str, payload: dict[str, Any]) -> dict[str, Any]:
        data = json.dumps(payload).encode("utf-8")
        request = urllib.request.Request(
            f"{self.base_url}{path}",
            data=data,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(request, timeout=self.timeout) as response:
            return json.loads(response.read().decode("utf-8"))


def run_smoke(bridge: HttpBridge, goal: str, max_steps: int = 15) -> dict[str, Any]:
    for step in range(max_steps):
        state = bridge.get_json("/state")
        if state.get("goal") == goal and state.get("arrived"):
            return {"status": "passed", "step": step, "state": state}
        bridge.post_json("/command", {"baritone": f"#goto {goal}"})
    return {"status": "failed", "step": max_steps, "reason": "maximum steps reached"}
