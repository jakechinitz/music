#!/usr/bin/env python3
"""Builds the review file that takes your coaching back into the player's Music app.

    python review_file.py --read read.json [--report DIR/report.json]
                          [--focus playing|singing|both] [--instrument guitar|piano]
                          [--name NAME] [--note TEXT] [--out DIR]

read.json is the part only you can write — your summary and priorities:

    {
      "summary": "Two or three sentences: what is going well, and the one thing to fix first.",
      "seen": "What the frames showed, naming frame times. null when there was no picture.",
      "priorities": [
        { "finding": "hesitations", "title": "...", "evidence": "...", "cause": "...",
          "fixes": ["..."], "analogy": "...",
          "drill": { "title": "...", "minutes": 3, "steps": ["..."], "goal": "..." },
          "watch": { "title": "...", "url": "https://..." } }
      ]
    }

--report is the report.json that checkup.py saved. The check-up's id, date,
name and every measurement are taken from it, so no number is copied by hand.
Leave it out when nothing was measured (photos or a question only) and say
what the advice is about with --focus, --instrument and --name.

It saves <name>.review.json and prints it. End your reply with what it prints,
in one json code block: the player pastes the reply into the app's Coach page.
The full format is in references/review-file.md.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import uuid
from datetime import date
from pathlib import Path

# The skill's own folder may be read-only; do not try to write compiled copies into it.
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).parent))

import skill_profile as profile  # noqa: E402
from flags import FLAG_IDS  # noqa: E402

FORMAT = "music-review"
MOST_PRIORITIES = 3
NOTHING_MEASURED = {"voice": None, "rhythm": None, "tuning": None}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--read", type=Path, required=True, help="your summary and priorities, as JSON")
    parser.add_argument("--report", type=Path, help="the report.json saved by checkup.py")
    parser.add_argument("--focus", choices=["playing", "singing", "both"], help="what the advice is about, when there is no report")
    parser.add_argument("--instrument", choices=["guitar", "piano"])
    parser.add_argument("--name", help="a short name for this check-up, e.g. the song")
    parser.add_argument("--note", help="what the player said about themselves, when there is no report")
    parser.add_argument("--out", type=Path, help="folder to save into (default: next to the report, else here)")
    args = parser.parse_args()

    try:
        read = json.loads(args.read.read_text())
        report = json.loads(args.report.read_text()) if args.report else {}
    except FileNotFoundError as missing:
        print(f"No such file: {missing.filename}")
        return 1
    except json.JSONDecodeError as broken:
        print(f"Not valid JSON ({broken.msg}, line {broken.lineno} column {broken.colno}). Fix the file and run this again.")
        return 1

    errors, warnings = check(read)
    if errors:
        print("The review file was NOT written. Fix read.json and run this again:")
        for error in errors:
            print(f"  - {error}")
        return 1

    name = args.name or report.get("name") or report.get("file") or ""
    review = {
        "format": FORMAT,
        "version": 1,
        "checkup": report.get("checkup") or str(uuid.uuid4()),
        "recordedAt": report.get("recordedAt") or date.today().isoformat(),
        "name": name,
        "focus": args.focus or report.get("focus") or profile.DEFAULT_FOCUS,
        "instrument": args.instrument or report.get("instrument") or "guitar",
        "durationSeconds": report.get("seconds", 0),
        "note": args.note or report.get("note") or "",
        "measures": {**NOTHING_MEASURED, **(report.get("measures") or {})},
        "read": tidy(read),
    }

    text = render(review)
    # The layout is written by hand to stay short enough to paste; make sure it still says the same thing.
    assert json.loads(text) == review, "internal error: the printed file does not match its contents"

    folder = (args.out or (args.report.parent if args.report else Path.cwd())).resolve()
    folder.mkdir(parents=True, exist_ok=True)
    target = folder / f"{slug(name) or 'check-up'}.review.json"
    target.write_text(text + "\n")

    for warning in warnings:
        print(f"Note: {warning}")
    if not report:
        print("No report given: this review carries advice only, with no measurements.")
    print(f"Saved to {target}")
    print("End your reply with exactly this, in one json code block:\n")
    print(text)
    return 0


def check(read: object) -> tuple[list[str], list[str]]:
    """What is wrong with a read.json: errors stop the file being written, warnings do not."""
    if not isinstance(read, dict):
        return ["read.json must be one JSON object with summary, seen and priorities."], []
    errors, warnings = [], []
    if not text_of(read.get("summary")):
        warnings.append("there is no summary; the app shows it at the top of the review.")
    priorities = read.get("priorities")
    if not isinstance(priorities, list):
        return ['"priorities" must be a list (an empty list when there is nothing to fix).'], warnings
    if len(priorities) > MOST_PRIORITIES:
        errors.append(f"There are {len(priorities)} priorities; give at most {MOST_PRIORITIES}, most important first. A player given more fixes none of them.")

    for number, priority in enumerate(priorities, start=1):
        if not isinstance(priority, dict):
            errors.append(f"Priority {number} is not an object.")
            continue
        if not text_of(priority.get("title")):
            errors.append(f'Priority {number} has no "title".')
        drill = priority.get("drill")
        if not isinstance(drill, dict) or not [step for step in drill.get("steps") or [] if text_of(step)]:
            errors.append(f'Priority {number} has no drill steps. Every priority needs a "drill" with "steps"; the first one is what the app schedules daily.')
        else:
            minutes = drill.get("minutes")
            if not isinstance(minutes, (int, float)) or isinstance(minutes, bool) or not 1 <= minutes <= 10:
                errors.append(f"Priority {number}'s drill is {minutes!r} minutes; give a number from 1 to 10 (two to five is best).")
            if not text_of(drill.get("title")):
                warnings.append(f"priority {number}'s drill has no title.")
            if not text_of(drill.get("goal")):
                warnings.append(f'priority {number}\'s drill has no "goal" — the test for having got it.')
        finding = priority.get("finding")
        if finding is not None and finding not in FLAG_IDS:
            warnings.append(f'priority {number} names the finding "{finding}", which is not a flag id. Use the id the check-up printed, or null when it comes from the frames or their description.')
        watch = priority.get("watch")
        if watch is not None and not (isinstance(watch, dict) and text_of(watch.get("title")) and str(watch.get("url", "")).startswith("http")):
            warnings.append(f'priority {number}\'s "watch" is not a title and a link, so it was left out.')
    return errors, warnings


def tidy(read: dict) -> dict:
    """The read in the app's shape: plain one-line strings, and nothing the app cannot use."""
    priorities = []
    for priority in read["priorities"]:
        drill, watch = priority["drill"], priority.get("watch")
        has_watch = isinstance(watch, dict) and text_of(watch.get("title")) and str(watch.get("url", "")).startswith("http")
        priorities.append({
            "finding": priority.get("finding"),
            "title": text_of(priority.get("title")),
            "evidence": text_of(priority.get("evidence")),
            "cause": text_of(priority.get("cause")),
            "fixes": [text_of(fix) for fix in priority.get("fixes") or [] if text_of(fix)],
            "analogy": text_of(priority.get("analogy")),
            "drill": {
                "title": text_of(drill.get("title")),
                "minutes": drill["minutes"],
                "steps": [text_of(step) for step in drill["steps"] if text_of(step)],
                "goal": text_of(drill.get("goal")),
            },
            "watch": {"title": text_of(watch["title"]), "url": str(watch["url"]).strip()} if has_watch else None,
        })
    return {"summary": text_of(read.get("summary")), "seen": text_of(read.get("seen")) or None, "priorities": priorities}


def text_of(value: object) -> str:
    """A string on one line; anything that is not text counts as empty."""
    return " ".join(value.split()) if isinstance(value, str) else ""


def render(review: dict) -> str:
    """The file as JSON laid out to paste: one line per field, and each group of measurements on one line."""
    def one_line(value: object) -> str:
        return json.dumps(value, ensure_ascii=False)

    def block(pairs: dict, indent: str) -> list[str]:
        return [f"{indent}{one_line(key)}: {one_line(value)}{',' if index < len(pairs) - 1 else ''}" for index, (key, value) in enumerate(pairs.items())]

    top = {key: value for key, value in review.items() if key not in ("measures", "read")}
    read = review["read"]
    lines = ["{", *block(top, "  ")]
    lines[-1] += ","
    lines += ['  "measures": {', *block(review["measures"], "    "), "  },"]
    lines += ['  "read": {', *block({"summary": read["summary"], "seen": read["seen"]}, "    ")]
    lines[-1] += ","
    if not read["priorities"]:
        lines.append('    "priorities": []')
    else:
        lines.append('    "priorities": [')
        for index, priority in enumerate(read["priorities"]):
            lines += ["      {", *block(priority, "        "), "      }" + ("," if index < len(read["priorities"]) - 1 else "")]
        lines.append("    ]")
    lines += ["  }", "}"]
    return "\n".join(lines)


def slug(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")[:60]


if __name__ == "__main__":
    try:
        sys.exit(main())
    except BrokenPipeError:
        # The reader stopped listening (e.g. output piped to `head`); nothing is wrong.
        sys.exit(0)
