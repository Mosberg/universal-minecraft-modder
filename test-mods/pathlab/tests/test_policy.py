import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from tools.train_policy import ACTIONS, GRID_SIZE, GOALS, train_policy


class TrainedPolicyTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.policy_path = (
            ROOT
            / "fabric"
            / "src"
            / "main"
            / "resources"
            / "data"
            / "pathlab"
            / "policy.json"
        )
        cls.policy = json.loads(cls.policy_path.read_text(encoding="utf-8"))

    def test_checked_in_policy_matches_reproducible_training(self):
        self.assertEqual(self.policy, train_policy())

    def test_every_start_reaches_each_allowed_goal_with_legal_steps(self):
        actions = {name: (dx, dz) for name, dx, dz in ACTIONS}
        for goal_x, goal_z in GOALS:
            for start_x in range(GRID_SIZE):
                for start_z in range(GRID_SIZE):
                    x, z = start_x, start_z
                    visited = set()
                    state_key = (x, z, goal_x, goal_z)
                    while (x, z) != (goal_x, goal_z):
                        self.assertNotIn(state_key, visited, f"policy loop at {state_key}")
                        visited.add(state_key)
                        key = f"{x},{z},{goal_x},{goal_z}"
                        action = self.policy["policy"][key]
                        self.assertIn(action, actions)
                        dx, dz = actions[action]
                        x, z = x + dx, z + dz
                        self.assertTrue(0 <= x < GRID_SIZE and 0 <= z < GRID_SIZE)
                        state_key = (x, z, goal_x, goal_z)
                        self.assertLessEqual(len(visited), GRID_SIZE * GRID_SIZE)

    def test_trainer_is_deterministic(self):
        self.assertEqual(train_policy(), train_policy())


if __name__ == "__main__":
    unittest.main()
