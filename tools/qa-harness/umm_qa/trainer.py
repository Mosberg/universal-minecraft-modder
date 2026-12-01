from __future__ import annotations

from typing import Any


def run_episode(env: Any, policy: Any, max_steps: int = 600) -> dict[str, Any]:
    observation, info = env.reset()
    total_reward = 0.0
    for step in range(max_steps):
        action = policy(observation)
        observation, reward, terminated, truncated, info = env.step(action)
        total_reward += float(reward)
        if terminated or truncated:
            return {
                "success": bool(info.get("reason") == "goal reached"),
                "steps": step + 1,
                "reward": total_reward,
                "info": info,
            }
    return {"success": False, "steps": max_steps, "reward": total_reward, "info": info}
