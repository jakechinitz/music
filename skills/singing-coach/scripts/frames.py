#!/usr/bin/env python3
"""Takes extra still frames from a video, for a closer or better-timed look.

    python frames.py <video> --times 12.4,12.7,13.0 [--crop left,top,width,height] --out DIR

--times   moments in seconds. Several frames 0.2-0.3 s apart show a movement.
--crop    the part of the picture to keep, as fractions of its width and height.
          0,0.4,0.6,0.6 keeps the lower-left 60%. Use it when the hands are small in the frame.
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

# The skill's own folder may be read-only; do not try to write compiled copies into it.
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).parent))

import media  # noqa: E402


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("video", type=Path)
    parser.add_argument("--times", required=True, help="comma-separated seconds")
    parser.add_argument("--crop", help="left,top,width,height as fractions (0-1)")
    parser.add_argument("--out", type=Path, required=True, help="where to save them, e.g. the frames folder checkup.py made")
    args = parser.parse_args()

    crop = tuple(float(part) for part in args.crop.split(",")) if args.crop else None
    if crop and (len(crop) != 4 or not all(0 <= part <= 1 for part in crop)):
        print("--crop needs four fractions between 0 and 1: left,top,width,height")
        return 1

    args.out.mkdir(parents=True, exist_ok=True)
    for text in args.times.split(","):
        seconds = float(text)
        name = f"extra_{int(seconds // 60)}m{seconds % 60:05.2f}s{'_closeup' if crop else ''}.jpg"
        target = args.out / name
        if media.save_frame(args.video, seconds, target, crop):  # type: ignore[arg-type]
            print(target)
        else:
            print(f"Could not take a frame at {seconds} s")
    return 0


if __name__ == "__main__":
    sys.exit(main())
