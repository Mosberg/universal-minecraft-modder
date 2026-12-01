from __future__ import annotations

from typing import Any

from .smoke import HttpBridge
import gymnasium as gym
import numpy as np
from .verifier import EpisodeVerifier


class MinecraftBaritoneEnv(gym.Env):
    """Small Gymnasium-compatible shell for fake-bridge smoke tests."""

    def __init__(self, bridge: HttpBridge, goal: str) -> None:
        self.bridge = bridge
        self.goal = goal
        self.action_space = gym.spaces.Discrete(5)
        self.observation_space = gym.spaces.Box(low=-1.0, high=1.0, shape=(5,), dtype=np.float32)
        self._actions = ("north", "south", "east", "west", "stop")
        self.verifier = EpisodeVerifier()
        self.step_count = 0

    def reset(self, *, seed: int | None = None, options: dict[str, Any] | None = None):
        super().reset(seed=seed)
        reset = self.bridge.post_json("/episode/reset", {"episode": str(seed if seed is not None else "0")})
        reset.update(self.bridge.get_json("/state"))
        self.verifier.reset()
        self.step_count = 0
        return self._observe(reset), {"goal": self.goal}

    def step(self, action: int):
        self.step_count += 1
        name = self._actions[int(action)]
        state = self.bridge.get_json("/state")
        if name == "stop":
            payload = {"action": "stop"}
        else:
            position = state.get("position", {})
            x = int(position.get("blockX", 0))
            y = int(position.get("blockY", 93))
            z = int(position.get("blockZ", 0))
            if name == "north":
                z -= 4
            elif name == "south":
                z += 4
            elif name == "east":
                x += 4
            elif name == "west":
                x -= 4
            payload = {"action": "goto", "x": x, "y": y, "z": z}
        state.update(self.bridge.post_json("/command", payload))
        state.update(self.bridge.get_json("/state"))
        reward, terminated, reason = self.verifier.reward(state, self.step_count)
        truncated = self.step_count >= 600
        return self._observe(state), float(reward), terminated, truncated, {"reason": reason}

    @staticmethod
    def _observe(state: dict[str, Any]):
        position = state.get("position", {})
        x = float(position.get("x", 0.0)) / 1000.0
        z = float(position.get("z", 0.0)) / 1000.0
        health = float(state.get("health", 20.0)) / 20.0
        hunger = float(state.get("hunger", 20.0)) / 20.0
        baritone = 1.0 if state.get("baritone", {}).get("pathing") else 0.0
        return np.array([x, z, health, hunger, baritone], dtype=np.float32)

