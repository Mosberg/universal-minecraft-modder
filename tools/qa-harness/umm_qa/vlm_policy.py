from __future__ import annotations

import json
import urllib.request
from typing import Any


class VlmPolicy:
    def __init__(self, base_url: str = "http://127.0.0.1:1234",
                 model: str = "qwen/qwen3.5-9b", timeout: float = 60.0) -> None:
        self.base_url = base_url.rstrip("/")
        self.model = model
        self.timeout = timeout

    def inspect(self, image_base64: str, state: dict[str, Any]) -> dict[str, Any]:
        schema = {
            "type": "object",
            "properties": {
                "action": {"type": "string", "enum": ["goto", "mine", "place", "use", "stop", "wait"]},
                "target": {"type": "string"},
                "reason": {"type": "string"},
                "visual_issues": {"type": "array", "items": {"type": "string"}},
            },
            "required": ["action", "target", "reason", "visual_issues"],
            "additionalProperties": False,
        }
        payload = {
            "model": self.model,
            "temperature": 0.2,
            "reasoning_effort": "none",
            "max_tokens": 300,
            "response_format": {
                "type": "json_schema",
                "json_schema": {"name": "pathlab_vlm_action", "strict": True, "schema": schema},
            },
            "messages": [
                {
                    "role": "system",
                    "content": "Control only bounded Minecraft macro-actions. Never invent coordinates. "
                               "Use stop for hazards or stuck states.",
                },
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": json.dumps(state)},
                        {"type": "image_url", "image_url": {"url": f"data:image/png;base64,{image_base64}"}},
                    ],
                },
            ],
        }
        request = urllib.request.Request(
            f"{self.base_url}/v1/chat/completions",
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(request, timeout=self.timeout) as response:
            result = json.loads(response.read().decode("utf-8"))
        content = result["choices"][0]["message"].get("content", "")
        if not content:
            raise RuntimeError("VLM returned no structured content")
        parsed = json.loads(content)
        if not isinstance(parsed, dict) or "action" not in parsed:
            raise RuntimeError("VLM returned an invalid action")
        return parsed
