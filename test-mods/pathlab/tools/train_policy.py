#!/usr/bin/env python3
"""Train the small tabular Q-learning waypoint policy shipped with Pathlab."""

from __future__ import annotations

import argparse
import json
import random
from pathlib import Path
from typing import Any

GRID_SIZE = 5
GOALS = ((2, 0), (4, 2), (2, 4), (0, 2))
ACTIONS = (
    ("N", 0, -1),
    ("E", 1, 0),
    ("S", 0, 1),
    ("W", -1, 0),
)
EPISODES_PER_START = 160
MAX_STEPS = GRID_SIZE * GRID_SIZE * 2
DEFAULT_OUTPUT = (
    Path(__file__).resolve().parents[1]
    / "fabric"
    / "src"
    / "main"
    / "resources"
    / "data"
    / "pathlab"
    / "policy.json"
)


def valid_actions(x: int, z: int) -> list[int]:
    return [
        action_index
        for action_index, (_, dx, dz) in enumerate(ACTIONS)
        if 0 <= x + dx < GRID_SIZE and 0 <= z + dz < GRID_SIZE
    ]


def train_policy(seed: int = 20261201) -> dict[str, Any]:
    rng = random.Random(seed)
    policy: dict[str, str] = {}

    for goal_x, goal_z in GOALS:
        q_values = {
            (x, z): [0.0] * len(ACTIONS)
            for x in range(GRID_SIZE)
            for z in range(GRID_SIZE)
        }

        for start_x in range(GRID_SIZE):
            for start_z in range(GRID_SIZE):
                if (start_x, start_z) == (goal_x, goal_z):
                    continue
                for episode in range(EPISODES_PER_START):
                    x, z = start_x, start_z
                    epsilon = 0.27 - 0.24 * episode / (EPISODES_PER_START - 1)
                    for _ in range(MAX_STEPS):
                        legal = valid_actions(x, z)
                        if rng.random() < epsilon:
                            action_index = rng.choice(legal)
                        else:
                            best = max(q_values[(x, z)][index] for index in legal)
                            best_actions = [
                                index for index in legal if q_values[(x, z)][index] == best
                            ]
                            action_index = rng.choice(best_actions)

                        _, dx, dz = ACTIONS[action_index]
                        next_x, next_z = x + dx, z + dz
                        reached_goal = (next_x, next_z) == (goal_x, goal_z)
                        reward = 20.0 if reached_goal else -1.0
                        future = 0.0 if reached_goal else max(
                            q_values[(next_x, next_z)][index]
                            for index in valid_actions(next_x, next_z)
                        )
                        old_value = q_values[(x, z)][action_index]
                        q_values[(x, z)][action_index] = old_value + 0.25 * (
                            reward + 0.9 * future - old_value
                        )
                        x, z = next_x, next_z
                        if reached_goal:
                            break

        for start_x in range(GRID_SIZE):
            for start_z in range(GRID_SIZE):
                key = f"{start_x},{start_z},{goal_x},{goal_z}"
                if (start_x, start_z) == (goal_x, goal_z):
                    policy[key] = "N"
                    continue
                legal = valid_actions(start_x, start_z)
                best = max(q_values[(start_x, start_z)][index] for index in legal)
                best_actions = [
                    index for index in legal if q_values[(start_x, start_z)][index] == best
                ]
                policy[key] = ACTIONS[min(best_actions)][0]

    return {"size": GRID_SIZE, "seed": seed, "policy": dict(sorted(policy.items()))}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    args = parser.parse_args()

    result = train_policy()
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {len(result['policy'])} trained state-goal actions to {args.output}")


if __name__ == "__main__":
    main()
