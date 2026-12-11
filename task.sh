#!/usr/bin/env bash
# task_render.sh — full 1080x1920@30fps MP4 for one or more trends, with VO muxed
# at exact timeline offsets. usage: task_render.sh [t1 t2 t3]
set -uo pipefail

WHICH="${*:-t1 t2 t3}"
echo "TRENDS=$WHICH"
df -h / | tail -1
free -g | head -2

node -v; python3 -V
CHROME=$(command -v chromium-browser || command -v chromium || command -v google-chrome || true)
echo "CHROME=$CHROME"
[ -z "$CHROME" ] && { echo "FATAL no chrome"; exit 1; }
export CHROME_BIN="$CHROME"
export PUPPETEER_SKIP_DOWNLOAD=1

npm i --no-audit --no-fund puppeteer-core@23 >/dev/null 2>&1
echo "PPTR=$(node -e "console.log(require('puppeteer-core/package.json').version)" 2>/dev/null || echo FAIL)"

cd trendreel || { echo "FATAL no trendreel"; exit 1; }
python3 wire_fonts.py 2>&1 | tail -3
[ -f fonts/fs.css ] || { echo "FATAL fs.css missing"; exit 1; }

# timeline must be rebuilt from real VO durations (Rule Zero: scene length = VO length)
python3 timeline.py t1 t2 t3 2>&1 | tail -8

PORT=8251
python3 -m http.server $PORT --bind 127.0.0.1 >/tmp/srv.log 2>&1 &
SRV=$!
OK=0
for i in $(seq 1 40); do curl -sf "http://127.0.0.1:$PORT/t1.html" -o /dev/null && { OK=1; break; }; sleep 0.3; done
[ "$OK" = 1 ] && echo "SERVER_OK" || { echo "FATAL server down"; cat /tmp/srv.log; exit 1; }
export BASE_URL="http://127.0.0.1:$PORT"

node shoot.mjs 2>&1 | tail -8
echo "ASSET_COUNT=$(ls assets/*.png 2>/dev/null | wc -l)"

mkdir -p out
for T in $WHICH; do
  echo "======== $T ========"
  FR="frames_$T"
  rm -rf "$FR"
  node render_trend.mjs "$T" full 30 "$FR" 2>&1 | grep -E "FONT_GATE|FONTS |INFO|FRAMES_DONE|FR |FATAL|SCENE_ERR|PAGE_ERRORS|IMG_FAIL|RENDER_" | tail -20
  N=$(ls "$FR"/*.png 2>/dev/null | wc -l)
  echo "FRAMES_$T=$N"
  [ "$N" -eq 0 ] && { echo "FATAL no frames for $T"; continue; }

  # ---- build the VO track: each stem delayed to its scene start ----
  python3 - "$T" <<'PY' > /tmp/vo_$T.sh
import json, sys
T = sys.argv[1]
tl = json.load(open('timeline.json'))[T]
ins, filt, labs = [], [], []
for i, s in enumerate(tl['scenes']):
    ins.append(f"-i videos/{s['vo']}")
    ms = int(round(s['start'] * 1000))
    filt.append(f"[{i}:a]adelay={ms}|{ms},volume=1.0[a{i}]")
    labs.append(f"[a{i}]")
total_ms = int(round(tl['total'] * 1000))
print(' '.join(ins))
print(';'.join(filt) + ';' + ''.join(labs) +
      f"amix=inputs={len(labs)}:duration=longest:normalize=0,apad,atrim=0:{tl['total']},asetpts=N/SR/TB[out]")
print(tl['total'])
PY
  VO_IN=$(sed -n 1p /tmp/vo_$T.sh)
  VO_FX=$(sed -n 2p /tmp/vo_$T.sh)
  TOT=$(sed -n 3p /tmp/vo_$T.sh)
  echo "VO_TOTAL=${TOT}s"

  ffmpeg -y -loglevel error $VO_IN -filter_complex "$VO_FX" -map "[out]" -c:a aac -b:a 192k -ar 48000 "out/${T}_vo.m4a" 2>&1 | tail -5
  if [ ! -s "out/${T}_vo.m4a" ]; then echo "FATAL vo mux failed for $T"; continue; fi
  ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 "out/${T}_vo.m4a" | sed "s/^/VO_DUR_$T=/"

  ffmpeg -y -loglevel error -framerate 30 -i "$FR/f_%05d.png" -i "out/${T}_vo.m4a" \
    -c:v libx264 -preset veryfast -crf 19 -pix_fmt yuv420p -profile:v high -level 4.1 \
    -r 30 -g 60 -movflags +faststart -c:a aac -b:a 192k -shortest \
    "out/${T}.mp4" 2>&1 | tail -5

  if [ -s "out/${T}.mp4" ]; then
    echo "MP4_$T=$(stat -c%s "out/${T}.mp4") bytes"
    ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,nb_frames -show_entries format=duration -of default=nw=1 "out/${T}.mp4"
    ffprobe -v error -select_streams a:0 -show_entries stream=codec_name,channels,sample_rate -of default=nw=1 "out/${T}.mp4"
    # strip frames to save space, keep mp4
    rm -rf "$FR"
  else
    echo "FATAL encode failed for $T"
  fi
done

kill $SRV 2>/dev/null || true
echo "== deliverable =="
ls -lh out/ 2>/dev/null
cd out 2>/dev/null && zip -q -9 reels_mp4.zip *.mp4 2>/dev/null && ls -lh reels_mp4.zip
echo DONE_RENDER
# task-id: 1797017570232676117
