"""Small tabular RL candidate-bandit policy for asset QA."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Iterable, Mapping


class CandidatePolicy:
    def __init__(self, path: Path, seed: int = 20261201) -> None:
        self.path = path
        self.values: dict[str, float] = {}
        self.runs = 0
        self.seed = seed
        self._load()

    def _load(self) -> None:
        if not self.path.exists():
            return
        data = json.loads(self.path.read_text(encoding="utf-8"))
        self.values = {str(key): float(value) for key, value in data.get("values", {}).items()}
        self.runs = int(data.get("runs", 0))
        self.seed = int(data.get("seed", self.seed))

    def score(self, candidate: Mapping[str, object]) -> float:
        score = 0.0
        if candidate.get("subject_visible") is True:
            score += 4.0
        elif candidate.get("subject_visible") is False:
            score -= 5.0

        issues = candidate.get("issues")
        if isinstance(issues, list):
            score -= 1.5 * len(issues)

        alpha = candidate.get("alpha_coverage")
        if isinstance(alpha, (int, float)):
            score += 1.5 * max(0.0, 1.0 - abs(float(alpha) - 0.35))

        return score

    def select(self, candidates: Iterable[Mapping[str, object]]) -> Mapping[str, object]:
        rows = list(candidates)
        if not rows:
            raise ValueError("The candidate policy received no candidates")

        for candidate in rows:
            candidate_id = str(candidate["id"])
            candidate["_value"] = self.values.get(candidate_id, 0.0) + self.score(candidate)

        return max(rows, key=lambda row: float(row["_value"]))

    def update(self, candidates: Iterable[Mapping[str, object]], chosen_id: str) -> None:
        for candidate in candidates:
            candidate_id = str(candidate["id"])
            reward = self.score(candidate)
            if candidate_id == chosen_id:
                reward += 3.0
            old = self.values.get(candidate_id, 0.0)
            self.values[candidate_id] = old + 0.25 * (reward - old)
        self.runs += 1

    def save(self) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        data = {"seed": self.seed, "runs": self.runs, "values": dict(sorted(self.values.items()))}
        self.path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
