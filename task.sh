#!/usr/bin/env bash
# task_t1.sh — proof render for Reel 1 only: frames -> VO mux -> MP4,
# then the beat gate on the finished MP4 (no still may outlive 0.9s).
set -uo pipefail
echo "== env =="; df -h / | tail -1; node -v; python3 -V

if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "== installing ffmpeg (apt) =="
  { sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg; } 2>&1 | tail -2 || true
fi
if ! command -v ffmpeg >/dev/null 2>&1; then
  # apt is flaky on these runners: fall back to the static build, no sudo needed
  echo "== installing ffmpeg (static, no sudo) =="
  mkdir -p "$PWD/.ffbin"
  curl -fsSL --retry 3 -o /tmp/ff.tar.xz https://johnvansickle.com/ffmpeg/releases/ffmpeg-release-amd64-static.tar.xz \
    && tar -xJf /tmp/ff.tar.xz -C /tmp \
    && cp /tmp/ffmpeg-*-amd64-static/ffmpeg /tmp/ffmpeg-*-amd64-static/ffprobe "$PWD/.ffbin/" \
    && chmod +x "$PWD/.ffbin/"* \
    && export PATH="$PWD/.ffbin:$PATH"
fi
command -v ffmpeg  >/dev/null 2>&1 || { echo "FATAL no ffmpeg";  exit 1; }
command -v ffprobe >/dev/null 2>&1 || { echo "FATAL no ffprobe"; exit 1; }
echo "FFMPEG=$(command -v ffmpeg)"

CHROME=$(command -v chromium-browser || command -v chromium || command -v google-chrome || true)
echo "CHROME=$CHROME"; [ -z "$CHROME" ] && { echo "FATAL no chrome"; exit 1; }
export CHROME_BIN="$CHROME"; export PUPPETEER_SKIP_DOWNLOAD=1
npm i --no-audit --no-fund puppeteer-core@23 >/dev/null 2>&1
cd trendreel && npm i --no-audit --no-fund gsap@3 >/dev/null 2>&1 && echo GSAP_INSTALLED $(node -p "require('./node_modules/gsap/package.json').version" 2>/dev/null); cd ..
echo "PPTR=$(node -e "console.log(require('puppeteer-core/package.json').version)" 2>/dev/null || echo FAIL)"

cd trendreel || { echo "FATAL no trendreel"; exit 1; }
python3 wire_fonts.py 2>&1 | tail -3
[ -f fonts/fs.css ] || { echo "FATAL fs.css missing"; exit 1; }
python3 timeline.py t1 2>&1 | tail -3

PORT=8255
python3 -m http.server $PORT --bind 127.0.0.1 >/tmp/srv.log 2>&1 & SRV=$!
OK=0
for i in $(seq 1 40); do curl -sf "http://127.0.0.1:$PORT/t1.html" -o /dev/null && { OK=1; break; }; sleep 0.3; done
[ "$OK" = 1 ] && echo SERVER_OK || { echo "FATAL server down"; cat /tmp/srv.log; exit 1; }
export BASE_URL="http://127.0.0.1:$PORT"

node shoot_hires.mjs 2>&1 | tail -8
echo "ASSET_COUNT=$(ls assets/*.png 2>/dev/null | wc -l)"

mkdir -p out
T=t1
FR="frames_$T"; rm -rf "$FR"
node render_trend.mjs "$T" full 30 "$FR" 2>&1 \
  | grep -E "FONT_GATE|FRAMES_DONE|FATAL|SCENE_ERR_COUNT|PAGE_ERRORS|IMG_FAIL|RENDER_" | tail -8
N=$(ls "$FR"/*.png 2>/dev/null | wc -l); echo "FRAMES_$T=$N"
[ "$N" -eq 0 ] && { echo "FATAL no frames"; exit 1; }

python3 - "$T" <<'PY' > /tmp/vo_$T.sh
import json, sys
T=sys.argv[1]; tl=json.load(open('timeline.json'))[T]
ins,filt,labs=[],[],[]
for i,s in enumerate(tl['scenes']):
    ins.append(f"-i videos/{s['vo']}")
    ms=int(round(s['start']*1000))
    filt.append(f"[{i}:a]adelay={ms}|{ms},volume=1.0[a{i}]")
    labs.append(f"[a{i}]")
print(' '.join(ins))
print(';'.join(filt)+';'+''.join(labs)+
      f"amix=inputs={len(labs)}:duration=longest:normalize=0,apad,atrim=0:{tl['total']},asetpts=N/SR/TB[out]")
print(tl['total'])
PY
VO_IN=$(sed -n 1p /tmp/vo_$T.sh); VO_FX=$(sed -n 2p /tmp/vo_$T.sh); TOT=$(sed -n 3p /tmp/vo_$T.sh)
ffmpeg -y -loglevel error $VO_IN -filter_complex "$VO_FX" -map "[out]" \
  -c:a aac -b:a 192k -ar 48000 "out/${T}_vo.m4a" 2>&1 | tail -3
[ -s "out/${T}_vo.m4a" ] || { echo "FATAL vo mux"; exit 1; }
echo "VO_TOTAL=${TOT}s"

ffmpeg -y -loglevel error -framerate 30 -i "$FR/f_%05d.png" -i "out/${T}_vo.m4a" \
  -c:v libx264 -preset veryfast -crf 19 -pix_fmt yuv420p -profile:v high -level 4.1 \
  -r 30 -g 60 -movflags +faststart -c:a aac -b:a 192k "out/${T}.mp4" 2>&1 | tail -3
# NOTE: no -shortest. The VO track is shorter than the timeline (45.5s vs
# 48.8s) and -shortest truncated the video to the audio length, dropping
# the whole CTA scene. Audio is already apad+atrim'd to the timeline total.
[ -s "out/${T}.mp4" ] || { echo "FATAL encode"; exit 1; }

echo "MP4_$T=$(stat -c%s "out/${T}.mp4") bytes"
ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,nb_frames \
  -show_entries format=duration -of default=nw=1 "out/${T}.mp4"

ffmpeg -y -loglevel error -i "out/${T}.mp4" \
  -vf "select='not(mod(n\,30))',scale=270:480,drawtext=text='%{eif\:n\:d}':x=8:y=8:fontsize=22:fontcolor=red,tile=6x5" \
  -frames:v 1 "out/${T}_sheet.jpg" 2>&1 | tail -2
[ -s "out/${T}_sheet.jpg" ] || echo "WARN no sheet"

# ---- BEAT GATE: longest run of near-identical frames on the finished MP4 ----
# Measured at 540x960 with YDIF: at 270px a dark UI frame with thin text
# under-reads as "still" even while the content moves (verified against the
# same MP4: 270/YAVG said 3.5s still, 540/YDIF said 0.03s in that scene).
echo "== beat gate (YDIF per frame @540, still = YDIF<1.0) =="
ffmpeg -nostats -v info -i "out/${T}.mp4" \
  -vf "scale=540:960,signalstats,metadata=print:key=lavfi.signalstats.YDIF" \
  -f null - 2>&1 | grep -o 'YDIF=[0-9.]*' | awk -F= '{print $2}' > /tmp/ydif_$T.txt
python3 - "$T" <<'PY'
import sys
T=sys.argv[1]
vals=[float(x) for x in open(f'/tmp/ydif_{T}.txt') if x.strip()]
TH=1.0; FPS=30
best=(0,0,0); run=1
for i,v in enumerate(vals):
    if v<TH:
        run = run+1 if i>0 and vals[i-1]<TH else 1
        if run>best[0]: best=(run, i-run+1, i)
print(f"MOTION_{T}: frames={len(vals)} longest_still={best[0]/FPS:.2f}s at {best[1]/FPS:.2f}s")
print(f"dead_ratio={sum(1 for v in vals if v<TH)/max(1,len(vals))*100:.1f}%")
print("BEAT_GATE", "PASS" if best[0]/FPS<=0.9 else "FAIL")
PY
rm -rf "$FR"
kill $SRV 2>/dev/null || true
echo "== deliverable =="; ls -lh out/
# ONE artifact path only: run.yml forwards a single glob, and two space-separated
# paths silently matched nothing (the mp4 never got uploaded). Zip the lot.
( cd out && zip -q -9 t1_deliverable.zip t1.mp4 t1_sheet.jpg t1_vo.m4a 2>/dev/null   || tar -czf t1_deliverable.zip t1.mp4 t1_sheet.jpg t1_vo.m4a )
ls -lh out/t1_deliverable.zip
echo DONE_T1
