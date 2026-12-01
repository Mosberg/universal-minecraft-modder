from __future__ import annotations

import json
import urllib.request
from pathlib import Path
from typing import Any


def poll_comfy(prompt_id: str, history_url: str, timeout: float = 30.0) -> dict[str, Any]:
    request = urllib.request.Request(f"{history_url}/{prompt_id}", method="GET")
    with urllib.request.urlopen(request, timeout=timeout) as response:
        return json.loads(response.read().decode("utf-8"))


def strip_stack(inputs: list[Path], output: Path, direction: str = "vertical") -> Path:
    try:
        from PIL import Image
    except ImportError as error:
        raise RuntimeError("Pillow is required for strip stacking") from error

    images = [Image.open(path).convert("RGBA") for path in inputs]
    if not images:
        raise ValueError("at least one input image is required")
    if direction == "horizontal":
        size = (sum(image.width for image in images), max(image.height for image in images))
        canvas = Image.new("RGBA", size)
        x = 0
        for image in images:
            canvas.paste(image, (x, 0))
            x += image.width
    else:
        size = (max(image.width for image in images), sum(image.height for image in images))
        canvas = Image.new("RGBA", size)
        y = 0
        for image in images:
            canvas.paste(image, (0, y))
            y += image.height
    output.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(output)
    return output
