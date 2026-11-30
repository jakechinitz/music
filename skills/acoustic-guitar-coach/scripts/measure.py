"""Measurements of a recording of guitar playing and/or singing.

A port of the Coach in the Music app (src/coach/analysis), so both give the
same numbers for the same recording. Everything works on mono audio at 16 kHz
and needs only numpy.

Three things are measured:
  measure_rhythm  - how steady the strumming or picking is
  measure_tuning  - whether the guitar itself is in tune
  measure_voice   - where sung notes land, and how they start and end
"""

from __future__ import annotations

import numpy as np

RATE = 16000
SILENCE_RMS = 0.008


def rms(samples: np.ndarray) -> float:
    return float(np.sqrt(np.mean(samples * samples))) if len(samples) else 0.0


def to_db(amplitude: float) -> float:
    return 20 * np.log10(max(amplitude, 1e-6))


def hz_to_midi(hz):
    return 69 + 12 * np.log2(np.asarray(hz) / 440)


def note_name(midi: float) -> str:
    names = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
    rounded = int(round(midi))
    return f"{names[rounded % 12]}{rounded // 12 - 1}"


def hann(size: int) -> np.ndarray:
    return 0.5 - 0.5 * np.cos(2 * np.pi * np.arange(size) / size)


# --- Rhythm ---------------------------------------------------------------

FLUX_FRAME = 512
FLUX_HOP = 160
MIN_GAP_SECONDS = 0.09
LATE_FRACTION = 0.22
WEAKEST_ATTACK = 0.3


def find_onsets(samples: np.ndarray) -> list[tuple[float, float]]:
    """Attacks as (time in seconds, loudness in dB): sudden rises in the spectrum."""
    if len(samples) < FLUX_FRAME * 2:
        return []
    frames = np.lib.stride_tricks.sliding_window_view(samples, FLUX_FRAME)[::FLUX_HOP]
    magnitudes = np.abs(np.fft.rfft(frames * hann(FLUX_FRAME), axis=1))[:, : FLUX_FRAME // 2]
    # Compressing magnitudes keeps quiet attacks visible next to loud ones.
    compressed = np.log1p(100 * magnitudes)
    previous = np.vstack([np.zeros((1, compressed.shape[1])), compressed[:-1]])
    flux = np.maximum(0, compressed - previous).sum(axis=1)

    window = round(0.1 / (FLUX_HOP / RATE))
    floor = float(np.median(flux))
    peaks = []
    for i in range(1, len(flux) - 1):
        if flux[i] > flux[i - 1] and flux[i] >= flux[i + 1]:
            local_average = float(np.mean(flux[max(0, i - window) : i + window]))
            if flux[i] > local_average * 1.5 + floor * 0.5:
                peaks.append((i, float(flux[i])))
    if not peaks:
        return []

    # Peaks that are tiny next to the real attacks are ripples inside a ringing chord.
    strengths = sorted(strength for _, strength in peaks)
    strong = strengths[min(len(strengths) - 1, int(0.8 * len(strengths)))]
    onsets: list[list[float]] = []
    for index, strength in peaks:
        if strength < strong * WEAKEST_ATTACK:
            continue
        time = (index * FLUX_HOP + FLUX_FRAME / 2) / RATE
        level = to_db(rms(samples[index * FLUX_HOP : index * FLUX_HOP + FLUX_FRAME * 4]))
        if onsets and time - onsets[-1][0] < MIN_GAP_SECONDS:
            onsets[-1][1] = max(onsets[-1][1], level)
            continue
        if level > -50:
            onsets.append([time, level])
    return [(time, level) for time, level in onsets]


def find_pulse(gaps: list[float]) -> float | None:
    """The basic pulse: the most common gap between attacks, or half of it if eighths are mixed in."""
    plausible = [gap for gap in gaps if 0.12 <= gap <= 1.5]
    if len(plausible) < 6:
        return None

    def near(centre: float) -> list[float]:
        return [gap for gap in plausible if abs(gap / centre - 1) < 0.2]

    commonest = plausible[0]
    for gap in plausible:
        if len(near(gap)) > len(near(commonest)):
            commonest = gap
    cluster = near(commonest)
    if len(cluster) < 4:
        return None
    pulse = float(np.median(cluster))
    halves = near(pulse / 2)
    return float(np.median(halves)) if len(halves) >= len(plausible) * 0.15 else pulse


def measure_rhythm(samples: np.ndarray) -> dict | None:
    onsets = find_onsets(samples)
    if len(onsets) < 10:
        return None
    times = [time for time, _ in onsets]
    gaps = [later - earlier for earlier, later in zip(times, times[1:])]
    pulse = find_pulse(gaps)
    if pulse is None:
        return None

    # Each gap should be a whole number of pulses; what is left over is the timing error.
    errors = []
    local_pulse = pulse
    for index, gap in enumerate(gaps):
        pulses = max(1, round(gap / local_pulse))
        if pulses > 4:
            continue
        error = gap / pulses / local_pulse - 1
        errors.append((times[index], error, pulses))
        # Follow gradual tempo changes so they count as drift, not as unevenness.
        if abs(error) < LATE_FRACTION:
            local_pulse += (gap / pulses - local_pulse) * 0.15

    def pulse_of(part: list[float]) -> float:
        return float(np.median([gap / max(1, round(gap / pulse)) for gap in part]))

    third = max(3, len(gaps) // 3)
    early, late = pulse_of(gaps[:third]), pulse_of(gaps[-third:])
    return {
        "onsetCount": len(onsets),
        "pulsesPerMinute": round(60 / pulse),
        "unevennessPercent": round(100 * float(np.median([abs(error) for _, error, _ in errors])), 1),
        "tempoChangePercent": round(100 * (early / late - 1), 1),
        "hesitations": [round(time, 1) for time, error, pulses in errors if error * pulses > LATE_FRACTION],
        "loudnessSpreadDb": round(float(np.std([level for _, level in onsets])), 1),
    }


# --- Tuning ---------------------------------------------------------------

TUNING_FRAME = 4096


def measure_tuning(samples: np.ndarray) -> dict | None:
    """How far the guitar sits from standard pitch, and how well its notes agree with each other."""
    bin_hz = RATE / TUNING_FRAME
    low, high = int(np.ceil(75 / bin_hz)), int(np.floor(700 / bin_hz))
    window = hann(TUNING_FRAME)
    vote_x = vote_y = weight_total = 0.0

    for start in range(0, len(samples) - TUNING_FRAME + 1, TUNING_FRAME):
        frame = samples[start : start + TUNING_FRAME]
        if rms(frame) < SILENCE_RMS:
            continue
        magnitudes = np.abs(np.fft.rfft(frame * window))
        peaks = []
        for b in range(max(1, low), min(high, len(magnitudes) - 1)):
            before, at, after = magnitudes[b - 1], magnitudes[b], magnitudes[b + 1]
            if at <= before or at < after:
                continue
            # Fit a parabola through the log magnitudes to find the true peak between bins.
            a, mid, c = np.log(before + 1e-12), np.log(at + 1e-12), np.log(after + 1e-12)
            peaks.append((b + 0.5 * (a - c) / (a - 2 * mid + c), at))
        # Each partial votes for a tuning offset; offsets wrap every 100 cents, so average on a circle.
        for position, magnitude in sorted(peaks, key=lambda peak: -peak[1])[:4]:
            midi = float(hz_to_midi(position * bin_hz))
            angle = 2 * np.pi * (midi - round(midi))
            vote_x += magnitude * np.cos(angle)
            vote_y += magnitude * np.sin(angle)
            weight_total += magnitude

    if weight_total == 0:
        return None
    return {
        "offsetCents": round(float(np.arctan2(vote_y, vote_x) / (2 * np.pi) * 100)),
        "agreement": round(float(np.hypot(vote_x, vote_y) / weight_total), 2),
    }


# --- Voice ----------------------------------------------------------------

PITCH_FRAME = 1024
PITCH_HOP_SECONDS = 0.02
NOTE_CHANGE_CENTS = 80
MIN_NOTE_SECONDS = 0.14
SCOOP_CENTS = 40
SAG_CENTS = 25


def track_pitch(samples: np.ndarray) -> list[tuple[float, float, float, float]]:
    """(time, midi, level, clarity) every 20 ms where a clear pitch is heard. YIN algorithm."""
    min_lag = max(2, RATE // 1000)
    max_lag = min(int(np.ceil(RATE / 70)), PITCH_FRAME // 2)
    span = PITCH_FRAME - max_lag
    hop = round(PITCH_HOP_SECONDS * RATE)
    points = []

    for start in range(0, len(samples) - PITCH_FRAME + 1, hop):
        frame = samples[start : start + PITCH_FRAME]
        level = rms(frame)
        if level <= SILENCE_RMS:
            continue
        shifted = np.lib.stride_tricks.sliding_window_view(frame, span)[1 : max_lag + 1]
        sums = ((frame[:span] - shifted) ** 2).sum(axis=1)
        running = np.cumsum(sums)
        # Cumulative-mean-normalised difference: about 0 at the true period, about 1 elsewhere.
        difference = np.concatenate([[1.0], np.where(running == 0, 1.0, sums * np.arange(1, max_lag + 1) / np.maximum(running, 1e-30))])

        lag = None
        candidate = min_lag
        while candidate <= max_lag:
            if difference[candidate] < 0.15:
                while candidate < max_lag and difference[candidate + 1] < difference[candidate]:
                    candidate += 1
                lag = candidate
                break
            candidate += 1
        if lag is None:
            lag = min_lag + int(np.argmin(difference[min_lag : max_lag + 1]))
        if difference[lag] > 0.5:
            continue

        before, at = difference[lag - 1], difference[lag]
        after = difference[lag + 1] if lag + 1 <= max_lag else 1.0
        curvature = before - 2 * at + after
        refined = lag + (0.5 * (before - after) / curvature if curvature else 0)
        clarity = 1 - at
        if clarity > 0.7:
            points.append(((start + PITCH_FRAME / 2) / RATE, float(hz_to_midi(RATE / refined)), level, float(clarity)))
    return points


def find_notes(points: list) -> list[dict]:
    """Groups pitch points into notes: a note lasts while the pitch stays near where it settled."""
    notes, current = [], []

    def middle(items: list) -> list:
        edge = len(items) // 4
        return items[edge : len(items) - edge or None]

    def close():
        seconds = len(current) * PITCH_HOP_SECONDS
        if seconds >= MIN_NOTE_SECONDS:
            # The middle of the note is where the singer meant it to be; the edges are transitions.
            centre = float(np.median([point[1] for point in middle(current)]))
            notes.append({"start": current[0][0], "points": list(current), "centre": centre, "seconds": seconds, "off": (centre - round(centre)) * 100})
        current.clear()

    for point in points:
        if current:
            paused = point[0] - current[-1][0] > PITCH_HOP_SECONDS * 2.5
            # Compare with the recent pitch, not the first sample, so a scoop does not split its own note.
            settled = float(np.median([p[1] for p in current[-6:]]))
            jumped = abs(point[1] - settled) * 100 > NOTE_CHANGE_CENTS and len(current) >= 4
            if paused or jumped:
                close()
        current.append(point)
    close()
    return notes


def measure_voice(samples: np.ndarray) -> dict | None:
    notes = find_notes(track_pitch(samples))
    if len(notes) < 4:
        return None

    def middle(items: list) -> list:
        edge = len(items) // 4
        return items[edge : len(items) - edge or None]

    def starts_low(note: dict) -> bool:
        opening = [p[1] for p in note["points"] if p[0] - note["start"] <= 0.1]
        return (np.mean(opening) - note["centre"]) * 100 <= -SCOOP_CENTS

    def ends_low(note: dict) -> bool:
        last = [p[1] for p in note["points"][-max(2, len(note["points"]) // 5) :]]
        return (np.mean(last) - note["centre"]) * 100 <= -SAG_CENTS

    def percent(part: int, whole: int) -> int:
        return round(100 * part / whole) if whole else 0

    offs = [note["off"] for note in notes]
    by_pitch = sorted(notes, key=lambda note: note["centre"])
    third = max(1, len(notes) // 3)
    longer = [note for note in notes if note["seconds"] >= 0.3]
    long = [note for note in notes if note["seconds"] >= 0.6]
    scoops = [note for note in longer if starts_low(note)]
    sagging = [note for note in long if ends_low(note)]
    levels = sorted(to_db(float(np.mean([p[2] for p in note["points"]]))) for note in notes)
    pick = lambda fraction: levels[min(len(levels) - 1, int(fraction * len(levels)))]  # noqa: E731
    wavers = [float(np.std([p[1] * 100 for p in middle(note["points"])])) for note in long]
    flattest = [note for note in sorted(notes, key=lambda note: note["off"])[:3] if note["off"] < -20]

    return {
        "noteCount": len(notes),
        "singingSeconds": round(sum(note["seconds"] for note in notes), 1),
        "lowestNote": note_name(by_pitch[0]["centre"]),
        "highestNote": note_name(by_pitch[-1]["centre"]),
        "biasCents": round(float(np.median(offs))),
        "spreadCents": round(float(np.std(offs))),
        "inTunePercent": percent(sum(abs(off) <= 20 for off in offs), len(offs)),
        "highNotesBiasCents": round(float(np.median([note["off"] for note in by_pitch[-third:]]))),
        "lowNotesBiasCents": round(float(np.median([note["off"] for note in by_pitch[:third]]))),
        "scoopPercent": percent(len(scoops), len(longer)),
        "saggingEndsPercent": percent(len(sagging), len(long)),
        "waverCents": round(float(np.median(wavers))) if wavers else 0,
        "clarity": round(float(np.mean([p[3] for note in notes for p in note["points"]])), 2),
        "dynamicRangeDb": round(pick(0.9) - pick(0.1), 1),
        "moments": {
            "scoops": [round(note["start"], 1) for note in scoops],
            "saggingEnds": [round(note["start"] + note["seconds"] * 0.7, 1) for note in sagging],
            "flattestNotes": [round(note["start"], 1) for note in flattest],
        },
    }
