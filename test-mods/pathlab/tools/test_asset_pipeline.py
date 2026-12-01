import json
import tempfile
import unittest
from pathlib import Path

from PIL import Image

from candidate_policy import CandidatePolicy
from asset_pipeline import alpha_coverage, fit_engine_asset, parse_size, set_workflow_candidate


class AssetPipelineTests(unittest.TestCase):
    def test_parse_size_rejects_malformed_values(self):
        self.assertEqual(parse_size("32x32"), (32, 32))
        with self.assertRaises(Exception):
            parse_size("32")

    def test_workflow_candidate_updates_only_known_nodes(self):
        workflow = {
            "1": {"inputs": {"text": "old"}},
            "2": {"inputs": {"seed": 1}},
            "3": {"inputs": {"width": 512, "height": 512}},
        }
        brief = {"prompt": "a blue potion"}
        candidate = set_workflow_candidate(
            workflow, 42, brief, (32, 32),
            "1", "2", "text", "seed", "3", "3",
        )
        self.assertEqual(candidate["1"]["inputs"]["text"], "a blue potion")
        self.assertEqual(candidate["2"]["inputs"]["seed"], 42)
        self.assertEqual(candidate["3"]["inputs"]["width"], 32)
        self.assertEqual(candidate["3"]["inputs"]["height"], 32)
        self.assertEqual(workflow["1"]["inputs"]["text"], "old")

    def test_fit_engine_asset_trims_centers_and_changes_size(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            source = root / "source.png"
            image = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
            image.paste((80, 120, 200, 255), (20, 10, 44, 34))
            image.save(source)

            output = root / "out.png"
            result = fit_engine_asset(source, output, (32, 32), nearest=True)
            with Image.open(output) as fitted:
                self.assertEqual(fitted.size, (32, 32))
                self.assertLessEqual(fitted.getbbox()[1], 32)
            self.assertEqual(result["size"], [32, 32])

    def test_rl_policy_prefers_visible_low_issue_candidate(self):
        with tempfile.TemporaryDirectory() as directory:
            policy = CandidatePolicy(Path(directory) / "policy.json")
            candidates = [
                {"id": "candidate-1", "subject_visible": False, "alpha_coverage": 0.1, "issues": ["missing"]},
                {"id": "candidate-2", "subject_visible": True, "alpha_coverage": 0.35, "issues": []},
            ]
            chosen = policy.select(candidates)
            policy.update(candidates, str(chosen["id"]))
            policy.save()
            self.assertEqual(chosen["id"], "candidate-2")
            saved = json.loads(policy.path.read_text(encoding="utf-8"))
            self.assertEqual(saved["runs"], 1)


if __name__ == "__main__":
    unittest.main()
