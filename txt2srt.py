#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
txt2srt.py
----------
Convert a multiline UTF-8 text file (one cue per non-empty line)
into an .srt subtitle file with fixed durations.

Usage:
    python txt2srt.py input.txt output.srt --fps 25 --frames 126

Defaults:
    fps=25, frames=126  (=> 5.04 s per cue)

Notes:
- Empty lines are ignored.
- Timing starts at 00:00:00,000 and advances evenly.
- Works fine for importing into Premiere Pro as captions.
"""

import argparse
from datetime import timedelta

def format_srt_time(seconds: float) -> str:
    ms = int(round(seconds * 1000.0))
    td = timedelta(milliseconds=ms)
    # format as HH:MM:SS,mmm
    total_seconds = int(td.total_seconds())
    hh = total_seconds // 3600
    mm = (total_seconds % 3600) // 60
    ss = total_seconds % 60
    mmm = ms % 1000
    return f"{hh:02d}:{mm:02d}:{ss:02d},{mmm:03d}"

def txt_to_srt(lines, step_seconds: float):
    cues = []
    t0 = 0.0
    for i, raw in enumerate(lines, start=1):
        text = raw.strip()
        if not text:
            continue
        t1 = t0 + step_seconds
        cues.append(f"{i}\n{format_srt_time(t0)} --> {format_srt_time(t1)}\n{text}\n")
        t0 = t1
    return "\n".join(cues).rstrip() + "\n"

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("input", help="path to UTF-8 .txt (one line per cue)")
    ap.add_argument("output", help="path to .srt to write")
    ap.add_argument("--fps", type=float, default=25.0, help="timeline FPS")
    ap.add_argument("--frames", type=int, default=126, help="frames per cue")
    args = ap.parse_args()

    step_seconds = args.frames / args.fps
    with open(args.input, "r", encoding="utf-8") as f:
        lines = f.readlines()

    srt = txt_to_srt(lines, step_seconds)
    with open(args.output, "w", encoding="utf-8") as f:
        f.write(srt)

    print(f"Wrote: {args.output}")
    print(f"Cues:  {sum(1 for l in lines if l.strip())}")
    print(f"Step:  {step_seconds:.3f} s (frames={args.frames} @ fps={args.fps})")

if __name__ == "__main__":
    main()
