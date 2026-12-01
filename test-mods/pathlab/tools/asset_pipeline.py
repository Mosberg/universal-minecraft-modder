#!/usr/bin/env python3
"""Local LLM -> optional ComfyUI -> VLM QA -> RL candidate selection -> engine-ready PNG pipeline."""

from __future__ import annotations

import argparse
import base64
import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

from PIL import Image, ImageDraw

from candidate_policy import CandidatePolicy


LM_STUDIO_URL = "http://127.0.0.1:1234"
COMFYUI_URL = "http://127.0.0.1:8188"


def post_json(url: str, payload: dict[str, Any], timeout: int = 120) -> dict[str, Any]:
    request = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            return json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as error:
        detail = error.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"HTTP {error.code} from {url}: {detail}") from error
    except urllib.error.URLError as error:
        raise RuntimeError(f"Cannot reach {url}: {error.reason}") from error


def get_json(url: str, timeout: int = 30) -> dict[str, Any]:
    try:
        with urllib.request.urlopen(url, timeout=timeout) as response:
            return json.loads(response.read().decode("utf-8"))
    except urllib.error.URLError as error:
        raise RuntimeError(f"Cannot reach {url}: {error.reason}") from error


def lm_completion(model: str, messages: list[dict[str, str]], schema: dict[str, Any],
                  thinking: bool = False, max_tokens: int = 1200) -> dict[str, Any]:
    payload = {
        "model": model,
        "messages": messages,
        "temperature": 0.7,
        "reasoning_effort": "none" if not thinking else "medium",
        "max_tokens": max_tokens,
        "response_format": {
            "type": "json_schema",
            "json_schema": {"name": "asset_pipeline_result", "strict": True, "schema": schema},
        },
    }
    result = post_json(f"{LM_STUDIO_URL}/v1/chat/completions", payload)
    content = result["choices"][0]["message"].get("content", "")
    if not content:
        raise RuntimeError("LM Studio returned no structured content")
    return json.loads(content)


def create_asset_brief(prompt: str, output_format: str, size: str,
                      model: str) -> dict[str, Any]:
    schema = {
        "type": "object",
        "properties": {
            "subject": {"type": "string"},
            "composition": {"type": "string"},
            "style": {"type": "string"},
            "palette": {"type": "array", "items": {"type": "string"}},
            "prompt": {"type": "string"},
            "negative_prompt": {"type": "string"},
            "target_format": {"type": "string"},
            "target_size": {"type": "string"},
            "qa_requirements": {"type": "array", "items": {"type": "string"}},
        },
        "required": [
            "subject", "composition", "style", "palette", "prompt",
            "negative_prompt", "target_format", "target_size", "qa_requirements",
        ],
        "additionalProperties": False,
    }
    return lm_completion(
        model,
        [
            {"role": "system", "content":
             "Create a concise, original Minecraft-mod asset brief. "
             "Use the game-engine style rules implied by the target format. "
             "Do not reference real people, logos, copyrighted characters, or proprietary assets."},
            {"role": "user", "content":
             json.dumps({"idea": prompt, "target_format": output_format, "target_size": size})},
        ],
        schema,
    )


def set_workflow_candidate(workflow: dict[str, Any], seed: int, brief: dict[str, Any],
                           size: tuple[int, int], prompt_node: str, seed_node: str,
                           prompt_field: str = "text", seed_field: str = "seed",
                           width_node: str | None = None, height_node: str | None = None) -> dict[str, Any]:
    candidate = json.loads(json.dumps(workflow))
    if prompt_node not in candidate:
        raise RuntimeError(f"ComfyUI workflow has no prompt node {prompt_node}")
    candidate[prompt_node]["inputs"][prompt_field] = brief["prompt"]

    if seed_node not in candidate:
        raise RuntimeError(f"ComfyUI workflow has no seed node {seed_node}")
    candidate[seed_node]["inputs"][seed_field] = seed

    if width_node:
        if width_node not in candidate:
            raise RuntimeError(f"ComfyUI workflow has no width node {width_node}")
        candidate[width_node]["inputs"]["width"] = size[0]
    if height_node:
        if height_node not in candidate:
            raise RuntimeError(f"ComfyUI workflow has no height node {height_node}")
        candidate[height_node]["inputs"]["height"] = size[1]
    return candidate


def submit_comfy(workflow: dict[str, Any]) -> str:
    result = post_json(f"{COMFYUI_URL}/prompt", {"prompt": workflow}, timeout=30)
    if "prompt_id" not in result:
        raise RuntimeError(f"ComfyUI did not accept the workflow: {result}")
    return result["prompt_id"]


def wait_for_comfy(prompt_id: str, timeout_seconds: int = 300) -> dict[str, Any]:
    deadline = time.time() + timeout_seconds
    while time.time() < deadline:
        history = get_json(f"{COMFYUI_URL}/history/{prompt_id}", timeout=10)
        if prompt_id in history:
            entry = history[prompt_id]
            if entry.get("status", {}).get("completed"):
                return entry
            if entry.get("status", {}).get("status_str") == "error":
                raise RuntimeError(f"ComfyUI workflow failed: {entry}")
        time.sleep(1)
    raise TimeoutError(f"ComfyUI job {prompt_id} timed out")


def download_comfy_output(entry: dict[str, Any], destination: Path) -> list[Path]:
    downloaded: list[Path] = []
    for output in entry.get("outputs", {}).values():
        for image in output.get("images", []):
            params = urllib.parse.urlencode({
                "filename": image["filename"],
                "subfolder": image.get("subfolder", ""),
                "type": image.get("type", "output"),
            })
            url = f"{COMFYUI_URL}/view?{params}"
            request = urllib.request.Request(url)
            try:
                with urllib.request.urlopen(request, timeout=60) as response:
                    data = response.read()
            except urllib.error.URLError as error:
                raise RuntimeError(f"Cannot download ComfyUI output {url}: {error.reason}") from error
            destination.parent.mkdir(parents=True, exist_ok=True)
            destination.write_bytes(data)
            downloaded.append(destination)
            break
        if downloaded:
            break
    if not downloaded:
        raise RuntimeError("ComfyUI completed but returned no image output")
    return downloaded


def vlm_qa(image_path: Path, brief: dict[str, Any], model: str) -> dict[str, Any]:
    image_data = base64.b64encode(image_path.read_bytes()).decode("ascii")
    schema = {
        "type": "object",
        "properties": {
            "subject_visible": {"type": "boolean"},
            "summary": {"type": "string"},
            "alpha_coverage": {"type": "number", "minimum": 0.0, "maximum": 1.0},
            "issues": {"type": "array", "items": {"type": "string"}},
        },
        "required": ["subject_visible", "summary", "alpha_coverage", "issues"],
        "additionalProperties": False,
    }
    payload = {
        "model": model,
        "temperature": 0.7,
        "reasoning_effort": "none",
        "max_tokens": 500,
        "response_format": {
            "type": "json_schema",
            "json_schema": {"name": "asset_qa", "strict": True, "schema": schema},
        },
        "messages": [
            {"role": "system", "content":
             "Inspect this Minecraft-mod asset candidate for the QA requirements. "
             "Alpha coverage is the fraction of nontransparent pixels. "
             "Do not invent content; report only observable issues."},
            {"role": "user", "content": [
                {"type": "text", "text": json.dumps({
                    "subject": brief["subject"],
                    "style": brief["style"],
                    "requirements": brief["qa_requirements"],
                })},
                {"type": "image_url", "image_url": {"url": f"data:image/png;base64,{image_data}"}},
            ]},
        ],
    }
    result = post_json(f"{LM_STUDIO_URL}/v1/chat/completions", payload)
    content = result["choices"][0]["message"].get("content", "")
    if not content:
        raise RuntimeError("VLM returned no QA content")
    qa = json.loads(content)
    return qa


def alpha_coverage(image: Image.Image) -> float:
    if "A" not in image.getbands():
        return 1.0
    alpha = image.getchannel("A")
    histogram = alpha.histogram()
    opaque = sum(histogram[1:])
    return opaque / (alpha.width * alpha.height)


def fit_engine_asset(source: Path, destination: Path, size: tuple[int, int],
                     nearest: bool = True) -> dict[str, Any]:
    with Image.open(source) as opened:
        image = opened.convert("RGBA")
        alpha = image.getchannel("A")
        bounds = alpha.getbbox()
        if bounds:
            image = image.crop(bounds)

        image.thumbnail(size, Image.Resampling.NEAREST if nearest else Image.Resampling.LANCZOS)
        canvas = Image.new("RGBA", size, (0, 0, 0, 0))
        x = (size[0] - image.width) // 2
        y = size[1] - image.height
        canvas.alpha_composite(image, (x, y))
        destination.parent.mkdir(parents=True, exist_ok=True)
        canvas.save(destination, format="PNG", optimize=True)

        coverage = alpha_coverage(canvas)
        return {
            "source": str(source),
            "output": str(destination),
            "size": [size[0], size[1]],
            "alpha_coverage": coverage,
        }


def placeholder_contact_sheet(candidates: list[Path], destination: Path) -> Path:
    if not candidates:
        raise ValueError("No candidates for contact sheet")
    sheet = Image.new("RGB", (len(candidates) * 128, 128), (32, 32, 32))
    draw = ImageDraw.Draw(sheet)
    for index, path in enumerate(candidates):
        with Image.open(path).convert("RGBA") as image:
            image.thumbnail((112, 112), Image.Resampling.NEAREST)
            sheet.paste(image, (index * 128 + 8, 8), image)
        draw.text((index * 128 + 8, 116), str(index + 1), fill=(255, 255, 255))
    destination.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(destination)
    return destination


def append_manifest(path: Path, record: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("a", encoding="utf-8") as handle:
        handle.write(json.dumps(record, sort_keys=True) + "\n")


def parse_size(value: str) -> tuple[int, int]:
    parts = value.lower().split("x", 1)
    if len(parts) != 2:
        raise argparse.ArgumentTypeError("size must use WIDTHxHEIGHT, for example 32x32")
    width, height = int(parts[0]), int(parts[1])
    if width < 1 or height < 1 or width > 4096 or height > 4096:
        raise argparse.ArgumentTypeError("size must be from 1x1 to 4096x4096")
    return width, height


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("prompt")
    parser.add_argument("--output", type=Path, default=Path("assets/gen/pathlab"))
    parser.add_argument("--size", default="32x32")
    parser.add_argument("--format", default="pixel-art sprite")
    parser.add_argument("--workflow", type=Path)
    parser.add_argument("--prompt-node")
    parser.add_argument("--seed-node")
    parser.add_argument("--prompt-field", default="text")
    parser.add_argument("--seed-field", default="seed")
    parser.add_argument("--width-node")
    parser.add_argument("--height-node")
    parser.add_argument("--llm-model", default="qwen/qwen3.5-9b")
    parser.add_argument("--vlm-model", default="qwen/qwen3.5-9b")
    parser.add_argument("--candidates", type=int, default=4)
    parser.add_argument("--seed-start", type=int, default=20261201)
    parser.add_argument("--brief-only", action="store_true")
    parser.add_argument("--no-vlm", action="store_true")
    parser.add_argument("--nearest", action="store_true")
    args = parser.parse_args()

    size = parse_size(args.size)
    args.output.mkdir(parents=True, exist_ok=True)
    brief = create_asset_brief(args.prompt, args.format, args.size, args.llm_model)
    (args.output / "brief.json").write_text(json.dumps(brief, indent=2) + "\n", encoding="utf-8")
    append_manifest(args.output / "llm_manifest.jsonl", {
        "model": args.llm_model,
        "prompt": args.prompt,
        "brief": brief,
    })

    if args.brief_only:
        print(json.dumps({"brief": brief, "output": str(args.output)}, sort_keys=True))
        return 0
    if not args.workflow:
        raise RuntimeError("ComfyUI asset generation requires --workflow <API-format workflow JSON>")
    if not args.prompt_node or not args.seed_node:
        raise RuntimeError("--prompt-node and --seed-node are required with --workflow")

    workflow = json.loads(args.workflow.read_text(encoding="utf-8"))
    raw_dir = args.output / "raw"
    raw_dir.mkdir(parents=True, exist_ok=True)
    candidates: list[dict[str, Any]] = []

    for index in range(args.candidates):
        seed = args.seed_start + index
        candidate_workflow = set_workflow_candidate(
            workflow, seed, brief, size,
            args.prompt_node, args.seed_node,
            args.prompt_field, args.seed_field,
            args.width_node, args.height_node,
        )
        prompt_id = submit_comfy(candidate_workflow)
        entry = wait_for_comfy(prompt_id)
        candidate_raw = raw_dir / f"candidate_{index + 1}.png"
        download_comfy_output(entry, candidate_raw)

        if args.no_vlm:
            qa = {
                "subject_visible": True,
                "summary": "VLM QA was disabled",
                "alpha_coverage": alpha_coverage(Image.open(candidate_raw).convert("RGBA")),
                "issues": [],
            }
        else:
            qa = vlm_qa(candidate_raw, brief, args.vlm_model)

        candidates.append({"id": f"candidate-{index + 1}", "seed": seed, "path": str(candidate_raw), **qa})

    policy_path = args.output / "asset_rl_policy.json"
    policy = CandidatePolicy(policy_path)
    chosen = policy.select(candidates)
    policy.update(candidates, str(chosen["id"]))
    policy.save()

    fitted = fit_engine_asset(
        Path(str(chosen["path"])),
        args.output / "selected.png",
        size,
        nearest=args.nearest,
    )
    sheet = placeholder_contact_sheet(
        [Path(str(candidate["path"])) for candidate in candidates],
        args.output / "contact_sheet.png",
    )
    append_manifest(args.output / "asset_manifest.jsonl", {
        "brief": brief,
        "workflow": str(args.workflow),
        "llm_model": args.llm_model,
        "vlm_model": None if args.no_vlm else args.vlm_model,
        "chosen": chosen,
        "fitted": fitted,
        "contact_sheet": str(sheet),
        "policy": str(policy_path),
    })
    print(json.dumps({
        "brief": brief,
        "chosen": chosen,
        "selected": str(args.output / "selected.png"),
        "contact_sheet": str(sheet),
    }, indent=2, sort_keys=True))
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (RuntimeError, TimeoutError, ValueError, KeyError, json.JSONDecodeError) as error:
        print(f"asset-pipeline: {error}", file=sys.stderr)
        raise SystemExit(1)
