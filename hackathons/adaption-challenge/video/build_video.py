"""Assemble the Abhi AI demo video: slides and screen recordings, AI narration, burned-in captions.

Each segment is a picture (.png) or a screen recording (.mp4/.webm/.mov) plus one narration .wav.
A segment lasts as long as its narration plus a short pause; a recording is cut to that
length, or its last frame is held. Captions are the narration text, split by sentence.

Usage: python build_video.py WORK_DIR OUT.mp4
WORK_DIR holds narration.json, the NAME.wav files and the visuals listed in SEGMENTS.
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

PAUSE = 0.7
SEGMENTS = {  # narration name -> visual file in WORK_DIR (first one found is used)
    "01_cover": ["slide_cover.png"],
    "02_rumpa": ["slide_rumpa.png"],
    "03_demo_bengali": ["demo1.mp4", "demo1.webm", "demo1.mov", "demo1.png"],
    "04_demo_hindi": ["demo2.mp4", "demo2.webm", "demo2.mov", "demo2.png"],
    "05_demo_cheat": ["demo3.mp4", "demo3.webm", "demo3.mov", "demo3.png"],
    "06_results": ["slide_results.png"],
    "07_languages": ["slide_languages.png"],
    "08_data": ["slide_data.png"],
    "09_limits": ["slide_limits.png"],
    "10_release": ["slide_release.png"],
}
SIZE = "scale=1920:950:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:8:color=0x000000"


def duration(path: Path) -> float:
    """Return a media file's length in seconds."""
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
        capture_output=True, text=True, check=True,
    )
    return float(out.stdout.strip())


def stamp(seconds: float) -> str:
    """Format seconds as an SRT timestamp."""
    ms = int(round(seconds * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


def chunks(sentence: str, limit: int = 64) -> list[str]:
    """Break a long sentence into caption lines of at most `limit` characters, at spaces."""
    lines, line = [], ""
    for word in sentence.split():
        if line and len(line) + 1 + len(word) > limit:
            lines.append(line)
            line = word
        else:
            line = f"{line} {word}".strip()
    return lines + ([line] if line else [])


def captions(text: str, start: float, length: float) -> list[tuple[float, float, str]]:
    """Split the caption text into short lines, timed by their share of the characters."""
    sentences = [p.strip() for p in re.split(r"(?<=[.?!:])\s+", text) if p.strip()]
    parts = [line for sentence in sentences for line in chunks(sentence)]
    total = sum(len(p) for p in parts)
    cues, t = [], start
    for part in parts:
        span = length * len(part) / total
        cues.append((t, t + span, part))
        t += span
    return cues


def main() -> None:
    """Render each segment, join them, and burn in the captions."""
    work, out = Path(sys.argv[1]), Path(sys.argv[2])
    rows = json.loads((work / "narration.json").read_text(encoding="utf-8"))
    texts = {row[0]: row[2] if len(row) > 2 else row[1] for row in rows}  # third item: caption with digits
    parts, cues, clock = [], [], 0.0
    for i, (name, options) in enumerate(SEGMENTS.items()):
        visual = next((work / o for o in options if (work / o).exists()), None)
        if visual is None:
            raise SystemExit(f"missing visual for {name}: one of {options}")
        wav = work / f"{name}.wav"
        length = duration(wav) + PAUSE
        part = work / f"part_{i:02d}.mp4"
        if visual.suffix == ".png":
            video_in = ["-loop", "1", "-t", f"{length:.3f}", "-i", str(visual)]
            vf = SIZE
        else:
            length = max(length, duration(visual))  # show every sign in full; audio is padded
            video_in = ["-i", str(visual)]
            vf = f"{SIZE},tpad=stop_mode=clone:stop_duration={length:.3f},trim=duration={length:.3f}"
        subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error", *video_in, "-i", str(wav),
             "-filter_complex", f"[0:v]{vf},fps=30,format=yuv420p[v];[1:a]apad=whole_dur={length:.3f}[a]",
             "-map", "[v]", "-map", "[a]", "-t", f"{length:.3f}",
             "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-c:a", "aac", "-ar", "48000", str(part)],
            check=True,
        )
        cues += captions(texts[name], clock + 0.1, length - PAUSE)
        parts.append(part)
        clock += length
        print(f"{name}: {visual.name}, {length:.1f}s")
    srt = work / "captions.srt"
    srt.write_text(
        "\n".join(f"{n}\n{stamp(a)} --> {stamp(b)}\n{t}\n" for n, (a, b, t) in enumerate(cues, 1)), encoding="utf-8"
    )
    listing = work / "parts.txt"
    listing.write_text("".join(f"file '{p.name}'\n" for p in parts), encoding="utf-8")
    joined = work / "joined.mp4"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(listing),
                    "-c", "copy", str(joined)], check=True, cwd=work)
    style = "FontName=DejaVu Sans,FontSize=12,PrimaryColour=&H00FFFFFF,BackColour=&H00000000,BorderStyle=4,Outline=0,MarginV=6"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(joined),
                    "-vf", f"subtitles={srt.name}:force_style='{style}'",
                    "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-c:a", "copy", str(out.resolve())],
                   check=True, cwd=work)
    print(f"{out}: {duration(out):.1f}s")


if __name__ == "__main__":
    main()
