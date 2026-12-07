#!/bin/bash
# DEAD-AIR TEST — objective: what fraction of frames show no motion?
# Fails if >30% of frames are below the YAVG threshold.
set -uo pipefail
FPS=${1:-12}
export CHROME_BIN=$(which chromium chromium-browser google-chrome 2>/dev/null|head -1)
rm -rf /tmp/td_frames && mkdir -p /tmp/td_frames
node render.mjs full "$FPS" /tmp/td_frames >/dev/null 2>&1
N=$(ls /tmp/td_frames/*.png 2>/dev/null | wc -l)
[ "$N" -lt 10 ] && { echo "RENDER_FAIL frames=$N"; exit 2; }
ffmpeg -hide_banner -loglevel error -framerate "$FPS" -i /tmp/td_frames/f_%05d.png \
  -vf "scale=270:480,tblend=all_mode=difference,signalstats,metadata=print:file=/tmp/td_diff.txt" \
  -f null - 2>/dev/null
python3 - "$FPS" <<'PY'
import re,sys
fps=int(sys.argv[1])
vals=[float(m.group(1)) for ln in open('/tmp/td_diff.txt') for m in [re.search(r'YAVG=([0-9.]+)',ln)] if m]
if not vals: print("NO_DATA"); sys.exit(2)
thr=1.0
dead=sum(1 for v in vals if v<thr)
pct=100*dead/len(vals)
runs=[]; cur=0; start=0
for i,v in enumerate(vals):
    if v<thr:
        if cur==0: start=i
        cur+=1
    else:
        if cur: runs.append((start,cur)); cur=0
if cur: runs.append((start,cur))
runs.sort(key=lambda r:-r[1])
print(f"frames={len(vals)} fps={fps} dead={dead} ({pct:.1f}%)")
print("WORST DEAD ZONES (start -> end):")
for st,ln in runs[:5]:
    print(f"  {st/fps:6.2f}s -> {(st+ln)/fps:6.2f}s   ({ln/fps:.2f}s)")
print("VERDICT:", "FAIL" if pct>30 else "PASS")
sys.exit(3 if pct>30 else 0)
PY
