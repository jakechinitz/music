#!/usr/bin/env python3
"""One command that turns an uploaded video or recording into everything needed to coach from.

    python checkup.py <file> [--focus playing|singing|both] [--instrument guitar|piano] [--out DIR]

--focus says what is in the recording: the instrument alone (playing), voice
alone (singing), or someone singing while they play (both).

<file> can be a video, an audio recording, a zip containing either, or a
check-up pack exported from the Music app's Coach (a zip with checkup.json).

It prints the measurements, the flagged problems (most important first), what
is going well, and the still frames to look at, and saves it all in DIR. A
pack also carries what the app already knows about the player, printed first.
The last lines say how to build the review file that takes the coaching back
into the app (see review_file.py).
"""

from __future__ import annotations

import argparse
import json
import sys
import tempfile
import uuid
from datetime import date
from pathlib import Path

# The skill's own folder may be read-only; do not try to write compiled copies into it.
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).parent))

import media  # noqa: E402
import skill_profile as profile  # noqa: E402
from flags import clock, diagnose  # noqa: E402
from measure import measure_rhythm, measure_tuning, measure_voice  # noqa: E402

MIN_SECONDS = 5
MIN_FRAMES = 8
MAX_FRAMES = 12

PROBLEMS = {
    "no-ffmpeg": "This machine has no ffmpeg and it could not be installed, so video and compressed audio cannot be opened here. "
    "Ask the player for a .wav recording plus a few screenshots or photos of them playing, or for a check-up pack exported from the Music app.",
    "no-audio": "The file has no sound track, so nothing can be measured. Coach from the picture only, and ask for a recording with sound.",
    "unreadable": "The file could not be decoded. Ask the player to export it again as MP4 or WAV.",
}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("file", type=Path)
    parser.add_argument("--focus", choices=["playing", "singing", "both"], default=profile.DEFAULT_FOCUS, help=f"what is in the recording (default: {profile.DEFAULT_FOCUS})")
    parser.add_argument("--instrument", choices=["guitar", "piano"], default="guitar", help="what they play, when it is not a pack from the app (default: guitar)")
    parser.add_argument("--out", type=Path, default=Path(profile.OUT))
    args = parser.parse_args()

    if not args.file.exists():
        print(f"No such file: {args.file}")
        return 1
    # Absolute, so the printed paths work whatever the current folder is later.
    args.out = args.out.resolve()
    args.out.mkdir(parents=True, exist_ok=True)

    try:
        with tempfile.TemporaryDirectory() as work:
            source = media.unpack(args.file, Path(work))
            if source.is_dir() and (pack := next(source.rglob("checkup.json"), None)):
                report = read_pack(pack, args.out)
            else:
                recording = media.find_media(source) if source.is_dir() else source
                if recording is None:
                    print("The zip contains no video or audio file.")
                    return 1
                report = analyse(recording, args.focus, args.instrument, args.out)
    except media.MediaError as problem:
        print(PROBLEMS.get(str(problem), str(problem)))
        return 1

    (args.out / "report.json").write_text(json.dumps(report, indent=1))
    print_report(report, args.out)
    return 0


def analyse(recording: Path, focus: str, instrument: str, out: Path) -> dict:
    info = media.probe(recording)
    samples = media.load_audio(recording)
    seconds = len(samples) / media.RATE
    if seconds < MIN_SECONDS:
        raise media.MediaError(f"The recording is only {seconds:.0f} seconds long. At least {MIN_SECONDS} are needed; 30 to 90 work best.")

    measures = {
        "voice": measure_voice(samples) if focus != "playing" else None,
        "rhythm": measure_rhythm(samples) if focus != "singing" else None,
        # A voice on top would pull the tuning estimate around, so only judge the guitar alone.
        "tuning": measure_tuning(samples) if focus == "playing" else None,
    }
    flags, strengths = diagnose(measures, focus)

    frames = []
    if info["video"]:
        frame_dir = out / "frames"
        frame_dir.mkdir(exist_ok=True)
        for index, (time, why) in enumerate(plan_frames(measures, flags, seconds), start=1):
            target = frame_dir / f"{index:02d}_{int(time // 60)}m{time % 60:04.1f}s.jpg"
            if media.save_frame(recording, time, target):
                frames.append({"file": str(target), "seconds": round(time, 1), "why": why})

    overview = out / "overview.jpg"
    has_overview = media.save_overview([Path(frame["file"]) for frame in frames], overview)

    return {
        "source": "recording",
        # The Music app files the review under this id, so pasting the same reply twice adds one check-up, not two.
        "checkup": str(uuid.uuid4()),
        "name": recording.stem,
        "recordedAt": date.today().isoformat(),
        "overview": str(overview) if has_overview else None,
        "file": recording.name,
        "seconds": round(seconds, 1),
        "video": info["video"],
        "focus": focus,
        "instrument": instrument,
        "measures": measures,
        "flags": flags,
        "strengths": strengths,
        "frames": frames,
    }


def plan_frames(measures: dict, flags: list[dict], seconds: float) -> list[tuple[float, str]]:
    """Moments worth looking at: around what was heard going wrong, then spread across the rest."""
    latest = max(0.5, seconds - 0.5)
    chosen: list[tuple[float, str]] = []

    def gap_to(time: float) -> float:
        return min((abs(time - other) for other, _ in chosen), default=float("inf"))

    def add(time: float, why: str, spacing: float = 0.5) -> None:
        time = min(latest, max(0.3, time))
        if len(chosen) < MAX_FRAMES - 2 and gap_to(time) >= spacing:
            chosen.append((time, why))

    # A stall is a chord change that arrived late: three frames across it show the fretting hand moving.
    for stall in spread((measures.get("rhythm") or {}).get("stalls", []), 3):
        change = f" ({stall['chordBefore']} to {stall['chordAfter']}, best guess)" if stall.get("chordBefore") and stall.get("chordAfter") else ""
        at, gap = stall["at"], stall["gapSeconds"]
        add(at + 0.1, f"start of the stall at {clock(at)}{change}: last strum before the change", 0.15)
        add(at + gap / 2, "middle of that stall: hands mid-change", 0.15)
        add(at + gap + 0.05, "end of that stall: the new chord landing", 0.15)

    for flag in flags:
        if flag["id"] == "hesitations" and (measures.get("rhythm") or {}).get("stalls"):
            continue
        for moment in spread(flag["moments"], 2):
            add(moment + 0.2, f"{flag['id']} at {clock(moment)}")

    # The breath before a phrase, and the same phrase a second in, show how the singer breathes.
    voice = measures.get("voice") or {}
    for start in spread([start for start in voice.get("moments", {}).get("phraseStarts", []) if start > 1], 2):
        add(start - 0.25, f"the breath just before the phrase at {clock(start)}")
        add(start + 1.0, "a second into that phrase, to compare with the breath")
    if voice.get("moments", {}).get("longestNote") is not None and voice.get("longestNoteSeconds", 0) >= 1:
        add(voice["moments"]["longestNote"] + voice["longestNoteSeconds"] * 0.8, f"near the end of the longest held note ({voice['longestNoteSeconds']} s)")

    # Then keep adding whichever moment is furthest from everything already chosen.
    candidates = [min(latest, max(0.3, (i + 0.5) / 48 * seconds)) for i in range(48)]
    target = min(MAX_FRAMES, max(len(chosen) + 2, MIN_FRAMES))
    while len(chosen) < target:
        time = max(candidates, key=gap_to)
        if gap_to(time) < 1.0:
            break
        chosen.append((time, "general view"))
    return sorted(chosen)


def spread(items: list, count: int) -> list:
    """Up to `count` items taken evenly from across a list: first, last and between."""
    if len(items) <= count:
        return list(items)
    return [items[round(i * (len(items) - 1) / (count - 1))] for i in range(count)]


def read_pack(pack: Path, out: Path) -> dict:
    """A check-up already measured by the Music app: its numbers and frames are used as they are."""
    data = json.loads(pack.read_text())
    frame_dir = out / "frames"
    frame_dir.mkdir(exist_ok=True)
    frames = []
    for frame in data.get("frames", []):
        source = pack.parent / frame["file"]
        if source.exists():
            target = frame_dir / source.name
            target.write_bytes(source.read_bytes())
            frames.append({"file": str(target), "seconds": frame["seconds"], "why": frame.get("why", "from the app")})
    name = data.get("name", pack.parent.name)
    return {
        "source": "Music app check-up pack",
        # The app's own id for this check-up: the review goes back onto it. Older packs have none.
        "checkup": data.get("id") or str(uuid.uuid4()),
        "name": name,
        "recordedAt": data.get("recordedAt") or date.today().isoformat(),
        "file": name,
        "seconds": data["durationSeconds"],
        "video": "yes" if frames else None,
        "focus": data["focus"],
        "instrument": data.get("instrument", "guitar"),
        "note": data.get("note", ""),
        "context": data.get("context"),
        "measures": data["measures"],
        "flags": [{"id": f["id"], "severity": f["severity"], "evidence": f["evidence"], "moments": f.get("moments", [])} for f in data.get("findings", [])],
        "strengths": data.get("strengths", []),
        "frames": frames,
    }


def print_report(report: dict, out: Path) -> None:
    picture = f"video {report['video']}" if report["video"] else "audio only (no picture)"
    print(profile.TITLE)
    print(f"file: {report['file']} · {clock(report['seconds'])} · {picture} · source: {report['source']}")
    print(f"analysed as: {report['focus']}")
    if report.get("note"):
        print(f"the {profile.WHO} says: {report['note']}")
    print_context(report.get("context"))

    print("\nMEASUREMENTS")
    measured = False
    for name, values in report["measures"].items():
        if values:
            measured = True
            shown = {key: value for key, value in values.items() if key not in ("moments", "stalls", "pitchByNote")}
            print(f"  {name}: {json.dumps(shown)}")
            if values.get("pitchByNote"):
                landed = ", ".join(f"{entry['note']} {entry['offCents']:+d}c (x{entry['count']})" for entry in values["pitchByNote"])
                print(f"  where each pitch landed, lowest first: {landed}")
    if not measured:
        print("  Nothing could be measured: too few clear strums or notes. Coach from the picture, and ask for a closer, quieter recording.")

    housekeeping = [flag for flag in report["flags"] if flag.get("housekeeping")]
    problems = [flag for flag in report["flags"] if not flag.get("housekeeping")]
    if housekeeping:
        print("\nDO BEFORE PRACTISING (a quick fix, not one of the priorities)")
        for flag in housekeeping:
            print(f"  {flag['id']}: {flag['evidence']}")

    print(f"\nFLAGGED, most important first (advice for each id is in {profile.FINDINGS})")
    for flag in problems:
        print(f"  [{flag['severity']}] {flag['id']}: {flag['evidence']}")
    if not problems:
        print("  nothing")

    print("\nGOING WELL")
    for strength in report["strengths"] or ["(nothing measured as a clear strength)"]:
        print(f"  - {strength}")

    if report["frames"]:
        if report.get("overview"):
            print(f"\nALL FRAMES IN ONE IMAGE (look at this first, to check the {profile.WHO} is in shot): {report['overview']}")
            print("  Tiles are in the order listed below, left to right, then top to bottom.")
        print("\nFRAMES TO LOOK AT (open each one at full size)")
        for frame in report["frames"]:
            print(f"  {frame['file']}  — {clock(frame['seconds'])}, {frame['why']}")
    else:
        print("\nNo frames: there is no picture to look at, so posture and hands cannot be checked.")
    print(f"\nSaved to {out / 'report.json'}")

    print(f"\nREVIEW FILE (takes your coaching back into the {profile.WHO}'s Music app; format in references/review-file.md)")
    print(f"  After writing the feedback, save your summary and priorities as {out / 'read.json'}, then run:")
    print(f"  python {Path(__file__).parent / 'review_file.py'} --read {out / 'read.json'} --report {out / 'report.json'}")
    print("  It adds the measurements for you. End your reply with the file it prints, in one json code block.")


def print_context(context: dict | None) -> None:
    """What the app has seen of this person before. A chat has no memory; this is the history."""
    if not context:
        return
    lines = []
    level = context.get("level")
    if level:
        mastered, learning = level.get("mastered") or [], level.get("learning") or []
        lines.append(f"level on the app's learning path: {len(mastered)} skills mastered" + (f" (furthest along: {mastered[-1]})" if mastered else ""))
        if learning:
            lines.append(f"learning now: {', '.join(learning)}")
        if level.get("next"):
            lines.append(f"next skill on their path: {level['next']}")
    for pattern in context.get("patterns") or []:
        lines.append(f"keeps coming back: {pattern['problem']} ({pattern.get('findingId', '?')}) — flagged in {pattern['seenIn']} of the last {pattern['outOf']} check-ups")
    since = context.get("sinceLast")
    if since:
        lines.append(f"since the last check-up ({since.get('date', 'earlier')}):" + ("" if since.get("changes") or since.get("fixed") else " no number moved noticeably"))
        lines += [f"  {change}" for change in since.get("changes") or []]
        lines += [f"  fixed, no longer flagged: {title}" for title in since.get("fixed") or []]
    for drill in context.get("practising") or []:
        days = drill.get("daysPractised", 0)
        lines.append(f"was set the drill \"{drill['drill']}\" for \"{drill['problem']}\" on {drill.get('setOn', '?')}: practised on {days} day{'' if days == 1 else 's'}")
    if lines:
        print(f"\nWHAT THE APP ALREADY KNOWS ABOUT THIS {profile.WHO.upper()}")
        for line in lines:
            print(f"  {line}")


if __name__ == "__main__":
    try:
        sys.exit(main())
    except BrokenPipeError:
        # The reader stopped listening (e.g. output piped to `head`); nothing is wrong.
        sys.exit(0)
