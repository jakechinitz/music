#!/usr/bin/env python3
"""Builds the installable .skill files for the Claude app.

    python skills/package.py

Each skill gets a fresh copy of everything in skills/shared/ (the check-up
scripts and the references both skills use), so a skill is complete on its
own, and is then zipped to skills/<name>.skill. Edit shared files in
skills/shared/, never the copies inside a skill — those are overwritten here.
"""

from __future__ import annotations

import shutil
import zipfile
from pathlib import Path

ROOT = Path(__file__).parent
SHARED = ROOT / "shared"
# Kept out of the installable file: test cases and Python's caches.
EXCLUDED_DIRS = {"evals", "__pycache__"}


def main() -> None:
    for skill in sorted(path.parent for path in ROOT.glob("*/SKILL.md")):
        # Only the coaching skills use the shared check-up scripts; they mark this with a profile.
        uses_shared = (skill / "scripts" / "skill_profile.py").exists()
        for shared_file in (file for file in SHARED.rglob("*") if uses_shared and file.is_file() and "__pycache__" not in file.parts):
            copy = skill / shared_file.relative_to(SHARED)
            copy.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(shared_file, copy)

        target = ROOT / f"{skill.name}.skill"
        with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED) as archive:
            for file in sorted(skill.rglob("*")):
                if file.is_file() and not EXCLUDED_DIRS & set(file.relative_to(skill).parts) and file.suffix != ".pyc":
                    archive.write(file, file.relative_to(ROOT))
        print(f"{target.relative_to(ROOT.parent)}  {target.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
