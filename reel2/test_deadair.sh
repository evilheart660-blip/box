#!/bin/bash
# DEAD-AIR TEST — measures the motion signature the reference actually has.
#
# The old version failed anything over 30% "dead" frames. Measured against the
# two reference films that threshold is wrong: premium motion.mp4 sits at 42.4%
# dead and 2nd premium motion.mp4 at 33.7%. They would both FAIL it.
#
# A premium edit is not uniformly busy, it BREATHES:
#   - long near-still holds where only atmosphere moves (median diff 1.4-1.8)
#   - a very few violent bursts 0.03-0.17s long (peak 144-167 = 81-121x median)
# So grade breath, dynamic range and burst presence — not average motion.
set -uo pipefail
FPS=${1:-12}
export CHROME_BIN=$(which chromium chromium-browser google-chrome 2>/dev/null|head -1)
rm -rf /tmp/td_frames && mkdir -p /tmp/td_frames
node render.mjs full "$FPS" /tmp/td_frames >/dev/null 2>&1
N=$(ls /tmp/td_frames/*.png 2>/dev/null | wc -l)
[ "$N" -lt 10 ] && { echo "RENDER_FAIL frames=$N"; exit 2; }
ffmpeg -hide_banner -loglevel error -framerate "$FPS" -i /tmp/td_frames/f_%05d.png \
  -vf "scale=540:960,tblend=all_mode=difference,signalstats,metadata=print:file=/tmp/td_diff.txt" \
  -f null - 2>/dev/null
python3 - "$FPS" <<'PY'
import re,sys
fps=int(sys.argv[1])
vals=[float(m.group(1)) for ln in open('/tmp/td_diff.txt') for m in [re.search(r'YAVG=([0-9.]+)',ln)] if m]
if not vals: print("NO_DATA"); sys.exit(2)
n=len(vals); sv=sorted(vals)
med=sv[n//2]; p90=sv[int(n*.9)]; p99=sv[int(n*.99)]; mx=max(vals)
dr = mx/med if med>0 else 0
dead=sum(1 for v in vals if v<1.0); pct=100*dead/n

def runs(flags):
    out=[];cur=0;st=0
    for i,f in enumerate(flags):
        if f:
            if cur==0: st=i
            cur+=1
        elif cur: out.append((st,cur)); cur=0
    if cur: out.append((st,cur))
    return sorted(out,key=lambda r:-r[1])

bq=runs([v<2.0 for v in vals])          # quiet holds
bb=runs([v>12.0 for v in vals])         # bursts
longholds=[(s,l) for s,l in bq if l>=0.6*fps]
bursts=[(s,l) for s,l in bb]

print(f"frames={n} fps={fps}")
print(f"median={med:6.2f}  p90={p90:6.2f}  p99={p99:7.2f}  max={mx:7.2f}")
print(f"DYNAMIC RANGE max/median = {dr:5.1f}x   (reference: 81-121x)")
print(f"dead<1.0 = {pct:.1f}%                   (reference: 33.7-42.4%)")
print(f"bursts >12 = {len(bursts)}              (reference: 5-7)")
print(f"quiet holds >=0.6s = {len(longholds)}")
if longholds:
    print("  longest holds:")
    for s,l in longholds[:4]:
        print(f"    {s/fps:6.2f}s -> {(s+l)/fps:6.2f}s   ({l/fps:.2f}s)")
if bursts:
    print("  burst windows:")
    for s,l in bursts[:6]:
        print(f"    {s/fps:6.2f}s   {l/fps:.2f}s")

fails=[]
if not (25.0 <= pct <= 52.0): fails.append(f"dead% {pct:.1f} outside reference band 25-52")
if dr < 25.0: fails.append(f"dynamic range {dr:.1f}x too flat (need >=25x; ref 81-121x)")
if mx < 55.0: fails.append(f"peak {mx:.1f} too low - no real burst (ref 144-167)")
if len(bursts) < 3: fails.append(f"only {len(bursts)} bursts (ref 5-7)")
if not longholds: fails.append("no quiet hold >=0.6s - the film never rests")
elif max(l for _,l in longholds)/fps > 3.2: fails.append(f"longest hold {max(l for _,l in longholds)/fps:.2f}s too long (ref max 2.6s)")

print()
if fails:
    print("VERDICT: FAIL")
    for f in fails: print("  - "+f)
    sys.exit(3)
print("VERDICT: PASS")
sys.exit(0)
PY
