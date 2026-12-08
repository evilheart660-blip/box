set -uo pipefail
if ! command -v ffmpeg >/dev/null 2>&1; then
  (sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg) >/dev/null 2>&1
fi
command -v ffmpeg >/dev/null || { echo FFMPEG_FAIL; exit 1; }
export CHROME_BIN=$(which chromium chromium-browser google-chrome 2>/dev/null|head -1)
cd reel && npm i --silent puppeteer-core >/dev/null 2>&1

echo "=== DIAG ==="
node -v; echo "CHROME=$CHROME_BIN"; ls -la vo.mp3 fonts/

echo "=== VO DURATION ==="
VOD=$(ffprobe -v error -show_entries format=duration -of csv=p=0 vo.mp3)
echo "VO=$VOD"
python3 -c "
import re,sys
s=open('index.html').read()
m=re.search(r'const DUR\s*=\s*([\d.]+)',s)
print('DUR_in_html='+m.group(1))
print('MATCH' if abs(float(m.group(1))-float('$VOD'))<1.0 else 'MISMATCH')
"

echo "=== TEST (12fps) ==="
rm -rf /tmp/td && mkdir -p /tmp/td
node render.mjs full 12 /tmp/td 2>&1 | grep -E "pageerror|FATAL|INFO" | head -8
N=$(ls /tmp/td/*.png 2>/dev/null | wc -l)
echo "FRAMES_RENDERED $N"
if [ "$N" -lt 60 ]; then echo "RENDER_FAIL frames=$N"; exit 2; fi

# frame-diff at 12fps
ffmpeg -hide_banner -loglevel error -framerate 12 -i /tmp/td/f_%05d.png \
  -vf "scale=540:960,tblend=all_mode=difference,signalstats,metadata=print:file=/tmp/d.txt" \
  -f null - 2>/dev/null

python3 - <<'PY'
import re
v=[float(m) for m in re.findall(r'YAVG=([\d.]+)', open('/tmp/d.txt').read())]
FPS=12
n=len(v); sv=sorted(v)
med=sv[n//2]; mx=max(v); p99=sv[int(n*.99)]
dr=mx/med if med>0 else 0
dead=sum(1 for x in v if x<1.0); pct=100*dead/n

def runs(flags):
    out=[];cur=0;st=0
    for i,f in enumerate(flags):
        if f:
            if cur==0: st=i
            cur+=1
        elif cur: out.append((st,cur)); cur=0
    if cur: out.append((st,cur))
    return sorted(out,key=lambda r:-r[1])

frozen=runs([x<2.0 for x in v])
longest=frozen[0][1]/FPS if frozen else 0.0

print(f"frames={n} fps={FPS}")
print(f"median={med:6.2f} p99={p99:6.2f} max={mx:6.2f}  DR={dr:.1f}x")
print(f"dead<1.0 = {pct:.1f}%")
print(f"LONGEST FROZEN RUN (<2.0) = {longest:.2f}s   [RULE ZERO: must be <=0.80s]")
print("  worst frozen windows:")
for s,l in frozen[:6]:
    print(f"    {s/FPS:6.2f}s -> {(s+l)/FPS:6.2f}s  ({l/FPS:.2f}s)")

fails=[]
# NOTE: at 12fps each sampled frame spans 2.5x the motion of a 30fps frame,
# so absolute diff values are NOT comparable with the 30fps reference.
# Grade only what is fps-invariant here; measure the real signature on the master.
if longest>0.80: fails.append(f"FROZEN {longest:.2f}s > 0.80s - frame sits while VO moves (RULE ZERO)")
if med<0.8:      fails.append(f"median {med:.2f} too still")
if pct>58.0:     fails.append(f"dead {pct:.1f}% - too much of the film is inert")
print()
if fails:
    print("VERDICT: FAIL")
    for f in fails: print("  - "+f)
    print("PASSNUM 0")
else:
    print("VERDICT: PASS"); print("PASSNUM 1")
PY

PASSNUM=$(python3 - <<'PY'
import re
v=[float(m) for m in re.findall(r'YAVG=([\d.]+)', open('/tmp/d.txt').read())]
FPS=12; n=len(v); sv=sorted(v); med=sv[n//2]; mx=max(v)
dr=mx/med if med>0 else 0
cur=0; longest=0
for x in v:
    if x<2.0: cur+=1; longest=max(longest,cur)
    else: cur=0
print(1 if (longest/FPS)<=0.80 and med>=0.8 else 0)
PY
)
if [ "$PASSNUM" != "1" ]; then echo "RENDER SKIPPED"; exit 0; fi

echo "=== RENDER 30fps ==="
W=/home/runner/work/box/box/work
node render.mjs full 30 frames 2>&1|tail -1
ffmpeg -hide_banner -loglevel error -framerate 30 -i frames/f_%05d.png -c:v libx264 \
  -preset slow -crf 17 -pix_fmt yuv420p -movflags +faststart "$W/silent.mp4" -y
echo "=== MUX VO ==="
ffmpeg -hide_banner -loglevel error -i "$W/silent.mp4" -i reel/vo.mp3 \
  -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "$W/MEASURE_v10.mp4" -y
ffmpeg -hide_banner -loglevel error -i "$W/MEASURE_v10.mp4" -vf "fps=1/2,scale=300:-2,tile=6x4" \
  -frames:v 1 -update 1 "$W/sheet_v10.png" -y
cp reel/vo.mp3 "$W/vo.mp3" 2>/dev/null || true
cd "$W" && zip -q deliver10.zip MEASURE_v10.mp4 sheet_v10.png
ls -la deliver10.zip
ffprobe -v error -show_entries format=duration,size:stream=codec_type,width,height,nb_frames -of default=nw=1 MEASURE_v10.mp4
md5sum MEASURE_v10.mp4

echo "=== SIGNATURE @30fps (same method as the reference) ==="
SIG=/home/runner/work/box/box/work/sig.txt
rm -f "$SIG"
ffmpeg -hide_banner -loglevel error -i "$W/MEASURE_v10.mp4" \
  -vf "scale=540:960,tblend=all_mode=difference,signalstats,metadata=print:file=$SIG" \
  -f null - || echo "SIG_FFMPEG_FAIL"
if [ -s "$SIG" ]; then
python3 - <<'PY2'
import re
v=[float(m) for m in re.findall(r'YAVG=([\d.]+)', open('/home/runner/work/box/box/work/sig.txt').read())]
if not v:
    print("SIG_EMPTY"); raise SystemExit
n=len(v); sv=sorted(v)
med=sv[n//2]; mx=max(v); p99=sv[int(n*.99)]; p90=sv[int(n*.9)]
print(f"MASTER frames={n}  median={med:.2f}  p90={p90:.2f}  p99={p99:.2f}  max={mx:.2f}")
print(f"DR max/med = {mx/med:.1f}x     REF: 81-121x")
print(f"dead<1.0   = {100*sum(1 for x in v if x<1.0)/n:.1f}%   REF: 33.7-42.4%")
bursts=0
for i in range(n):
    lo=max(0,i-6); hi=min(n,i+7); loc=sorted(v[lo:hi])[len(v[lo:hi])//2]
    if v[i]>4*max(loc,0.5): bursts+=1
print(f"local spikes >4x local median = {bursts}   REF bursts: 5-7")
longest=0;cur=0
for x in v:
    if x<1.0: cur+=1; longest=max(longest,cur)
    else: cur=0
print(f"longest near-static run = {longest/30:.2f}s")
PY2
else
  echo "SIG_MISSING"
fi
echo "=== DONE ==="
# task-id: 1796702561882758467
