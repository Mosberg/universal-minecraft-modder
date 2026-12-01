from __future__ import annotations

import argparse
import json
import uuid
from pathlib import Path

from .smoke import HttpBridge, run_smoke
from .gym_environment import MinecraftBaritoneEnv
from .trajectory import TrajectoryWriter
from .trainer import run_episode


def main() -> int:
    parser = argparse.ArgumentParser(prog="umm-qa")
    sub = parser.add_subparsers(dest="command", required=True)
    smoke = sub.add_parser("smoke")
    smoke.add_argument("--goal", required=True)
    smoke.add_argument("--bridge", default="http://127.0.0.1:8765")
    smoke.add_argument("--timeout", type=float, default=30.0)
    smoke.add_argument("--max-steps", type=int, default=15)
    rl = sub.add_parser("rl")
    rl.add_argument("--goal", required=True)
    rl.add_argument("--bridge", default="http://127.0.0.1:8765")
    rl.add_argument("--timeout", type=float, default=30.0)
    rl.add_argument("--episodes", type=int, default=1)
    rl.add_argument("--max-steps", type=int, default=600)
    rl.add_argument("--output", type=Path, default=Path("artifacts/rl"))
    args = parser.parse_args()

    if args.command == "smoke":
        result = run_smoke(HttpBridge(args.bridge, args.timeout), args.goal, args.max_steps)
        print(json.dumps(result, indent=2))
        return 0 if result["status"] == "passed" else 1
    if args.command == "rl":
        bridge = HttpBridge(args.bridge, args.timeout)
        env = MinecraftBaritoneEnv(bridge, args.goal)
        action_by_goal = {"north": 0, "east": 1, "south": 2, "west": 3}
        if args.goal not in action_by_goal:
            print(json.dumps({"error": "goal must be north, east, south or west"}))
            return 1
        policy_action = lambda _observation: action_by_goal[args.goal]
        all_results = []
        for episode in range(args.episodes):
            episode_id = f"{uuid.uuid4()}"
            result = run_episode(env, policy_action, args.max_steps)
            writer = TrajectoryWriter(args.output, episode_id)
            writer.save(result)
            all_results.append({"episode": episode_id, **result})
        print(json.dumps(all_results, indent=2))
        return 0 if all(result["success"] for result in all_results) else 1
    return 1
