from __future__ import annotations

from typing import Any


class EpisodeVerifier:
    def __init__(self, goal: tuple[float, float] | None = None) -> None:
        self.goal = goal
        self.previous_position: tuple[float, float] | None = None
        self.stuck_steps = 0

    def reset(self) -> None:
        self.previous_position = None
        self.stuck_steps = 0

    def reward(self, state: dict[str, Any], step: int) -> tuple[float, bool, str]:
        position = state.get("position", {})
        x = float(position.get("x", 0.0))
        z = float(position.get("z", 0.0))
        health = float(state.get("health", 20.0))
        hunger = float(state.get("hunger", 20.0))

        if health <= 0:
            return -20.0, True, "player died"
        if hunger <= 0:
            return -10.0, True, "player starved"

        current = (x, z)
        if self.previous_position is not None:
            if abs(current[0] - self.previous_position[0]) < 0.05 and abs(current[1] - self.previous_position[1]) < 0.05:
                self.stuck_steps += 1
            else:
                self.stuck_steps = 0
        self.previous_position = current

        reward = -0.05
        if self.goal is not None:
            distance = ((x - self.goal[0]) ** 2 + (z - self.goal[1]) ** 2) ** 0.5
            if distance <= 2.0:
                return reward + 20.0, True, "goal reached"
            reward -= min(distance / 100.0, 1.0)

        if self.stuck_steps >= 12:
            return reward - 5.0, True, "stuck timeout"
        return reward, False, ""
