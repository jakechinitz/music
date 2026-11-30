"""Getting sound and pictures out of whatever file was uploaded.

Uses ffmpeg. If the machine has none, tries the copy bundled with the
imageio-ffmpeg Python package (installing it if allowed). Plain WAV files are
read without ffmpeg at all.
"""

from __future__ import annotations

import re
import shutil
import subprocess
import sys
import wave
import zipfile
from pathlib import Path

import numpy as np

RATE = 16000
MEDIA_SUFFIXES = {".mp4", ".mov", ".m4v", ".webm", ".mkv", ".avi", ".3gp", ".wav", ".mp3", ".m4a", ".aac", ".ogg", ".opus", ".flac"}
_ffmpeg: str | None | bool = False


class MediaError(Exception):
    """A problem to explain to the player in plain words."""


def find_ffmpeg() -> str | None:
    global _ffmpeg
    if _ffmpeg is not False:
        return _ffmpeg  # type: ignore[return-value]
    _ffmpeg = shutil.which("ffmpeg")
    if not _ffmpeg:
        for attempt in ("import", "install"):
            try:
                if attempt == "install":
                    subprocess.run([sys.executable, "-m", "pip", "install", "--quiet", "imageio-ffmpeg"], check=True, capture_output=True, timeout=180)
                import imageio_ffmpeg  # type: ignore[import-not-found]

                _ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
                break
            except Exception:
                continue
    return _ffmpeg or None  # type: ignore[return-value]


def unpack(path: Path, work: Path) -> Path:
    """If the upload is a zip, unpacks it and returns the folder; otherwise returns the file."""
    if path.suffix.lower() != ".zip":
        return path
    target = work / "unzipped"
    with zipfile.ZipFile(path) as archive:
        archive.extractall(target)
    return target


def find_media(folder: Path) -> Path | None:
    files = sorted((f for f in folder.rglob("*") if f.suffix.lower() in MEDIA_SUFFIXES), key=lambda f: -f.stat().st_size)
    return files[0] if files else None


def probe(path: Path) -> dict:
    """Length of the file and whether it has a picture."""
    ffmpeg = find_ffmpeg()
    if not ffmpeg:
        if path.suffix.lower() == ".wav":
            with wave.open(str(path)) as audio:
                return {"seconds": audio.getnframes() / audio.getframerate(), "video": None}
        raise MediaError("no-ffmpeg")
    text = subprocess.run([ffmpeg, "-hide_banner", "-i", str(path)], capture_output=True, text=True).stderr
    duration = re.search(r"Duration: (\d+):(\d+):([\d.]+)", text)
    seconds = int(duration[1]) * 3600 + int(duration[2]) * 60 + float(duration[3]) if duration else 0.0
    # Album art inside an audio file is listed as a video stream; it is not a video of the player.
    video = next((line for line in text.splitlines() if "Video:" in line and "attached pic" not in line), None)
    size = re.search(r"(\d{2,5})x(\d{2,5})", video) if video else None
    if "Audio:" not in text:
        raise MediaError("no-audio")
    return {"seconds": seconds, "video": f"{size[1]}x{size[2]}" if size else None}


def load_audio(path: Path) -> np.ndarray:
    """The sound of the file as mono float samples at 16 kHz."""
    ffmpeg = find_ffmpeg()
    if ffmpeg:
        result = subprocess.run([ffmpeg, "-v", "error", "-i", str(path), "-vn", "-ac", "1", "-ar", str(RATE), "-f", "s16le", "-"], capture_output=True)
        if result.returncode != 0 or not result.stdout:
            raise MediaError("unreadable")
        return np.frombuffer(result.stdout, dtype=np.int16).astype(np.float32) / 32768
    return _load_wav(path)


def _load_wav(path: Path) -> np.ndarray:
    if path.suffix.lower() != ".wav":
        raise MediaError("no-ffmpeg")
    with wave.open(str(path)) as audio:
        if audio.getsampwidth() != 2:
            raise MediaError("no-ffmpeg")
        data = np.frombuffer(audio.readframes(audio.getnframes()), dtype=np.int16).astype(np.float32) / 32768
        data = data.reshape(-1, audio.getnchannels()).mean(axis=1)
        factor = max(1, round(audio.getframerate() / RATE))
        if abs(audio.getframerate() / factor - RATE) > 2000:
            raise MediaError("no-ffmpeg")
        usable = len(data) // factor * factor
        return data[:usable].reshape(-1, factor).mean(axis=1)


def save_frame(video: Path, seconds: float, target: Path, crop: tuple[float, float, float, float] | None = None, max_side: int = 1280) -> bool:
    """Saves one still picture. `crop` is (left, top, width, height) as fractions of the picture."""
    ffmpeg = find_ffmpeg()
    if not ffmpeg:
        return False
    filters = []
    if crop:
        left, top, width, height = crop
        filters.append(f"crop=iw*{width}:ih*{height}:iw*{left}:ih*{top}")
    filters.append(f"scale='if(gt(iw,ih),min({max_side},iw),-2)':'if(gt(iw,ih),-2,min({max_side},ih))'")
    command = [ffmpeg, "-v", "error", "-y", "-ss", f"{max(0, seconds):.2f}", "-i", str(video), "-frames:v", "1", "-vf", ",".join(filters), "-q:v", "3", str(target)]
    subprocess.run(command, capture_output=True)
    return target.exists() and target.stat().st_size > 0


def save_overview(frames: list[Path], target: Path, columns: int = 4) -> bool:
    """One image with every frame as a small tile, in order, left to right then top to bottom."""
    ffmpeg = find_ffmpeg()
    if not ffmpeg or len(frames) < 2:
        return False
    rows = -(-len(frames) // columns)
    command = [ffmpeg, "-v", "error", "-y"]
    for frame in frames:
        command += ["-i", str(frame)]
    scaled = "".join(f"[{index}:v]scale=480:-2,setsar=1[t{index}];" for index in range(len(frames)))
    tiles = "".join(f"[t{index}]" for index in range(len(frames)))
    layout = "|".join(f"{(index % columns) * 480}_{index // columns}*h0" for index in range(len(frames)))
    command += ["-filter_complex", f"{scaled}{tiles}xstack=inputs={len(frames)}:layout={layout}:fill=black", "-frames:v", "1", "-q:v", "4", str(target)]
    subprocess.run(command, capture_output=True)
    return rows > 0 and target.exists() and target.stat().st_size > 0
