from __future__ import annotations

from pathlib import Path


class LogErrorWatchdog:
    def __init__(self, patterns: tuple[str, ...] = ("Exception", "ERROR", "failed")) -> None:
        self.patterns = patterns

    def check(self, log_file: str | Path) -> list[str]:
        path = Path(log_file)
        if not path.exists():
            return []
        matches: list[str] = []
        for line in path.read_text(encoding="utf-8", errors="replace").splitlines():
            if any(pattern.lower() in line.lower() for pattern in self.patterns):
                matches.append(line)
        return matches
