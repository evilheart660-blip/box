#!/usr/bin/env python3
"""retime.py - set R2.html SCENES and task_mux2.sh DURS from the final voice WAVs.

Each scene lasts exactly as long as its VO line plus a small breathing gap, so
the reel stays brisk and no line ever bleeds into the next scene.

usage: python3 retime.py <voice_dir_with_L01..L12.wav> [gap]
"""
import json
import re
import subprocess
import sys
from pathlib import Path

vdir = Path(sys.argv[1])
gap = float(sys.argv[2]) if len(sys.argv) > 2 else 0.30
ROOT = Path(__file__).resolve().parent


def probe(p):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                        "-of", "csv=p=0", str(p)], capture_output=True, text=True)
    return float(r.stdout.strip())


durs = []
for i in range(1, 13):
    f = vdir / f"L{i:02d}.wav"
    if not f.exists():
        sys.exit(f"missing {f}")
    durs.append(probe(f))

# s11 holds L11, a short beat, then L12; s12 is the 1.2s loop coda
scene = [round(d + gap, 2) for d in durs[:10]]
scene.append(round(durs[10] + 0.40 + durs[11] + 0.25, 2))
scene.append(1.20)
total = round(sum(scene), 2)
print("DURS", scene)
print("TOTAL", total)
if not (45 <= total <= 60):
    sys.exit(f"TOTAL {total}s outside the 45-60s rule - shorten a line or the gap")

# R2.html
html = ROOT / "r2pack" / "R2.html"
src = html.read_text(encoding="utf-8")
block = "const SCENES = [\n" + "".join(
    f"  {{id:'s{i+1}',{' ' if i < 9 else ''}dur:{d:.2f}}},\n" for i, d in enumerate(scene)
) + "];"
src2, n = re.subn(r"const SCENES = \[.*?\];", block, src, count=1, flags=re.S)
if n != 1:
    sys.exit("SCENES block not found in R2.html")
html.write_text(src2, encoding="utf-8")

# task_mux2.sh
mux = ROOT / "task_mux2.sh"
ms = mux.read_text(encoding="utf-8")
ms2, n = re.subn(r"^DURS = \[.*?\]$", "DURS = " + json.dumps(scene), ms, count=1, flags=re.M)
if n != 1:
    sys.exit("DURS line not found in task_mux2.sh")
mux.write_text(ms2, encoding="utf-8")
print("WROTE", html.name, mux.name)
