"""Turns measurements into flagged problems and strengths.

The same thresholds as the Music app's Coach (src/coach/findings.ts). Each flag
has an id; the advice for that id (cause, fixes, analogy, drill) is in
references/sound-findings.md.
"""

from __future__ import annotations


def clock(seconds: float) -> str:
    whole = max(0, round(seconds))
    return f"{whole // 60}:{whole % 60:02d}"


def _at(moments: list[float], limit: int = 10) -> str:
    shown = ", ".join(clock(moment) for moment in moments[:limit])
    return shown + (f" and {len(moments) - limit} more" if len(moments) > limit else "")


def flag_voice(voice: dict) -> tuple[list[dict], list[str]]:
    flags = []
    gap = voice["lowNotesBiasCents"] - voice["highNotesBiasCents"]
    moments = voice["moments"]

    if voice["highNotesBiasCents"] <= -18 and gap >= 12:
        flags.append({
            "id": "high-notes-flat", "severity": 3, "moments": moments["flattestNotes"],
            "evidence": f"Highest notes (up to {voice['highestNote']}) sat about {-voice['highNotesBiasCents']} cents under pitch; lower notes were within {abs(voice['lowNotesBiasCents'])} cents.{_flat_from(voice)}",
        })
    elif voice["biasCents"] <= -15:
        flags.append({
            "id": "flat-overall", "severity": 3 if voice["biasCents"] <= -25 else 2, "moments": moments["flattestNotes"],
            "evidence": f"Across {voice['noteCount']} notes the voice sat about {-voice['biasCents']} cents below pitch; {voice['inTunePercent']}% of notes landed within 20 cents.",
        })
    if voice["biasCents"] >= 15:
        flags.append({
            "id": "sharp-overall", "severity": 3 if voice["biasCents"] >= 25 else 2, "moments": [],
            "evidence": f"Across {voice['noteCount']} notes the voice sat about {voice['biasCents']} cents above pitch.",
        })
    if voice["saggingEndsPercent"] >= 30:
        flags.append({
            "id": "sagging-ends", "severity": 3, "moments": moments["saggingEnds"],
            "evidence": f"{voice['saggingEndsPercent']}% of held notes dropped 25 cents or more before they ended ({_at(moments['saggingEnds'])}).",
        })
    if voice["scoopPercent"] >= 35:
        flags.append({
            "id": "scooping", "severity": 2, "moments": moments["scoops"],
            "evidence": f"{voice['scoopPercent']}% of longer notes started 40 cents or more below pitch and slid up ({_at(moments['scoops'])}).",
        })
    elif voice.get("phraseCount", 0) >= 4 and voice.get("phraseStartsScoopedPercent", 0) >= 60:
        flags.append({
            "id": "scooping", "severity": 1, "moments": moments["scoops"],
            "evidence": f"The first note of {voice['phraseStartsScoopedPercent']}% of phrases started 40 cents or more below pitch and slid up ({_at(moments['scoops'])}); notes inside phrases started cleanly.",
        })
    vibrato = voice.get("vibrato") or {}
    # An even vibrato is meant to move the pitch; it is not unsteadiness.
    if voice["waverCents"] >= 22 and not vibrato.get("present"):
        flags.append({
            "id": "wavering", "severity": 2, "moments": [],
            "evidence": f"Held notes moved around by about ±{voice['waverCents']} cents; a steady note stays within about ±12.",
        })
    if voice["spreadCents"] >= 28 and voice["inTunePercent"] < 60:
        flags.append({
            "id": "inconsistent-pitch", "severity": 2, "moments": moments["flattestNotes"],
            "evidence": f"Only {voice['inTunePercent']}% of notes landed within 20 cents, scattering by about ±{voice['spreadCents']} cents in both directions.",
        })
    if voice["clarity"] < 0.82:
        flags.append({
            "id": "breathy-tone", "severity": 1, "moments": [],
            "evidence": f"Tone clarity measured {voice['clarity']:.2f}; a clean tone is above 0.9. A noisy room lowers this too.",
        })
    if voice["dynamicRangeDb"] < 5 and voice["noteCount"] >= 12:
        flags.append({
            "id": "flat-dynamics", "severity": 1, "moments": [],
            "evidence": f"Loudest and quietest notes were only {voice['dynamicRangeDb']} dB apart; expressive singing spans 10 dB or more.",
        })

    if vibrato.get("present") and (vibrato["rateHz"] < 4.5 or vibrato["rateHz"] > 7.5 or vibrato["extentCents"] > 90):
        kind = "slow and wide (a wobble)" if vibrato["rateHz"] < 4.5 or vibrato["extentCents"] > 90 else "very fast (a flutter)"
        flags.append({
            "id": "uneven-vibrato", "severity": 1, "moments": [moments.get("longestNote", 0)],
            "evidence": f"On the longest held note the vibrato was {kind}: {vibrato['rateHz']} per second, ±{vibrato['extentCents']} cents. A settled vibrato is about 5 to 7 per second and ±20 to 60 cents.",
        })
    if voice.get("phraseCount", 0) >= 6 and voice.get("longestPhraseSeconds", 99) < 3.5:
        flags.append({
            "id": "short-phrases", "severity": 1, "moments": moments.get("phraseStarts", [])[:4],
            "evidence": f"No phrase lasted longer than {voice['longestPhraseSeconds']} seconds across {voice['phraseCount']} phrases. That may be the song, or breaths being taken more often than the music asks.",
        })

    strengths = []
    if vibrato.get("present") and 4.5 <= vibrato["rateHz"] <= 7.5 and vibrato["extentCents"] <= 90:
        strengths.append(f"A natural, even vibrato on held notes ({vibrato['rateHz']} per second).")
    if voice["inTunePercent"] >= 75:
        strengths.append(f"{voice['inTunePercent']}% of sung notes landed in tune.")
    if voice["scoopPercent"] <= 15:
        strengths.append("Notes start cleanly, right on the pitch.")
    if voice["saggingEndsPercent"] <= 10 and voice["singingSeconds"] > 10:
        strengths.append("Pitch holds right to the end of long notes.")
    if 0 < voice["waverCents"] <= 12:
        strengths.append("Held notes do not wobble (how they end is judged separately).")
    if voice["dynamicRangeDb"] >= 10:
        strengths.append("The song is shaped with real changes in volume.")
    return flags, strengths


def _flat_from(voice: dict) -> str:
    start = voice.get("flatFrom")
    if not start:
        return ""
    return f" The flatness starts at {start['note']}: every pitch from there up ran flat ({start['notes']} of {start['ofNotes']} notes)."


def flag_rhythm(rhythm: dict) -> tuple[list[dict], list[str]]:
    flags = []
    stalls = rhythm["hesitations"]
    if len(stalls) >= 3:
        flags.append({
            "id": "hesitations", "severity": 3, "moments": stalls,
            "evidence": f"The pulse paused {len(stalls)} times ({_at(stalls)}). {_describe_stalls(rhythm)}",
        })
    if rhythm["tempoChangePercent"] >= 6:
        flags.append({"id": "rushing", "severity": 2, "moments": [], "evidence": f"Finished about {round(rhythm['tempoChangePercent'])}% faster than it started."})
    if rhythm["tempoChangePercent"] <= -6:
        flags.append({"id": "dragging", "severity": 2, "moments": [], "evidence": f"Finished about {round(-rhythm['tempoChangePercent'])}% slower than it started."})
    if rhythm["unevennessPercent"] >= 9:
        flags.append({
            "id": "uneven-rhythm", "severity": 2, "moments": [],
            "evidence": f"Attacks landed about ±{rhythm['unevennessPercent']}% of a beat away from an even pulse; steady players stay under about 4%.",
        })
    if rhythm["loudnessSpreadDb"] >= 5:
        flags.append({
            "id": "uneven-volume", "severity": 1, "moments": [],
            "evidence": f"Strum loudness varied by about ±{rhythm['loudnessSpreadDb']} dB, more than deliberate accents usually account for.",
        })

    strengths = []
    if rhythm["unevennessPercent"] <= 4:
        strengths.append(f"Timing is even (within ±{rhythm['unevennessPercent']}% of a beat).")
    if abs(rhythm["tempoChangePercent"]) <= 3:
        strengths.append("The tempo held from start to finish.")
    if not stalls:
        strengths.append("No stalls at chord changes.")
    return flags, strengths


def _describe_stalls(rhythm: dict) -> str:
    """How long the stalls were, whether they come regularly, and which chord changes they sit on."""
    details = rhythm.get("stalls")
    if not details:
        return "Between those moments the timing was fine."
    pulse = 60 / rhythm["pulsesPerMinute"]
    late = sorted(stall["lateByPulses"] * pulse for stall in details)
    parts = [f"Each stall delayed the next strum by about {late[len(late) // 2]:.2f} s (longest {late[-1]:.2f} s)."]

    # Pulses played between one stall and the next, not counting the lateness itself.
    spacing = [(later["at"] - earlier["at"]) / pulse - earlier["lateByPulses"] for earlier, later in zip(details, details[1:])]
    if len(spacing) >= 2:
        middle = sorted(spacing)[len(spacing) // 2]
        regular = all(abs(gap / middle - 1) < 0.3 for gap in spacing)
        parts.append(
            f"They come regularly, about every {round(middle)} pulses, which suggests every chord change rather than one awkward chord."
            if regular
            else "They are irregularly spaced, which suggests particular changes rather than every one."
        )

    changes: dict[str, int] = {}
    for stall in details:
        before, after = stall.get("chordBefore"), stall.get("chordAfter")
        if before and after and before != after:
            changes[f"{before} to {after}"] = changes.get(f"{before} to {after}", 0) + 1
    if changes:
        listed = ", ".join(f"{change} (x{count})" if count > 1 else change for change, count in sorted(changes.items(), key=lambda item: -item[1]))
        parts.append(f"Best guess at the changes involved, from the sound: {listed}. These are sounding chords; with a capo the shapes differ.")
    return " ".join(parts)


def flag_tuning(tuning: dict) -> tuple[list[dict], list[str]]:
    # Notes that disagree with each other give no single reliable offset.
    if abs(tuning["offsetCents"]) < 10 or tuning["agreement"] < 0.4:
        return [], ["The guitar is in tune."] if tuning["agreement"] >= 0.4 else []
    direction = "flat" if tuning["offsetCents"] < 0 else "sharp"
    return [{
        "id": "instrument-tuning", "severity": 3, "moments": [],
        # A quick fix to do before practising, rather than a technique problem to work on.
        "housekeeping": abs(tuning["offsetCents"]) < 30,
        "evidence": f"The guitar as a whole measured about {abs(tuning['offsetCents'])} cents {direction} of standard pitch; over 10 cents makes every chord sound slightly sour.",
    }], []


VOICE_FLAGS = {"high-notes-flat", "flat-overall", "sharp-overall", "sagging-ends", "scooping", "wavering", "inconsistent-pitch", "breathy-tone", "flat-dynamics"}
# Every id a flag can have. A review file names the flag each priority is about by one of these.
FLAG_IDS = VOICE_FLAGS | {"uneven-vibrato", "short-phrases", "hesitations", "rushing", "dragging", "uneven-rhythm", "uneven-volume", "instrument-tuning"}


def diagnose(measures: dict, focus: str) -> tuple[list[dict], list[str]]:
    flags, strengths = [], []
    for key, rule in (("voice", flag_voice), ("rhythm", flag_rhythm), ("tuning", flag_tuning)):
        if measures.get(key):
            found, good = rule(measures[key])
            flags += found
            strengths += good

    if focus == "both":
        # With the guitar in the same recording the voice numbers are approximate: say so and rank them lower.
        for flag in flags:
            if flag["id"] in VOICE_FLAGS:
                flag["severity"] = max(1, flag["severity"] - 1)
                flag["evidence"] += " (Approximate: the guitar is in the same recording.)"
    return sorted(flags, key=lambda flag: -flag["severity"]), strengths
