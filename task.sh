#!/usr/bin/env bash
# task.sh — full 1080x1920@30fps MP4 for t1/t2/t3, VO muxed at timeline offsets.
# FIX 2026-12-12: runner image has NO ffmpeg/ffprobe. Previous run rendered all
# frames fine (1200/972/904, 0 scene errors) then died at
# "task.sh: line 71: ffmpeg: command not found" -> zero MP4s. Install first.
set -uo pipefail

echo "== env =="
df -h / | tail -1
free -g | head -2
node -v; python3 -V

# ---------- ffmpeg ----------
if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "== installing ffmpeg =="
  { sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg; } 2>&1 | tail -3 || true
fi
if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "== apt failed, static build =="
  curl -fsSL -o /tmp/ff.tar.xz https://johnvansickle.com/ffmpeg/releases/ffmpeg-release-amd64-static.tar.xz \
    && tar -xJf /tmp/ff.tar.xz -C /tmp \
    && mkdir -p "$HOME/.local/bin" \
    && cp /tmp/ffmpeg-*-static/ffmpeg /tmp/ffmpeg-*-static/ffprobe "$HOME/.local/bin/" \
    && chmod +x "$HOME/.local/bin/"ff* \
    && export PATH="$HOME/.local/bin:$PATH"
fi
command -v ffmpeg  >/dev/null 2>&1 || { echo "FATAL no ffmpeg";  exit 1; }
command -v ffprobe >/dev/null 2>&1 || { echo "FATAL no ffprobe"; exit 1; }
echo "FFMPEG=$(command -v ffmpeg) $(ffmpeg -version 2>/dev/null | head -1)"

# ---------- chrome ----------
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

# Rule Zero: scene length = measured VO length
python3 timeline.py t1 t2 t3 2>&1 | tail -8

PORT=8251
python3 -m http.server $PORT --bind 127.0.0.1 >/tmp/srv.log 2>&1 &
SRV=$!
OK=0
for i in $(seq 1 40); do curl -sf "http://127.0.0.1:$PORT/t1.html" -o /dev/null && { OK=1; break; }; sleep 0.3; done
[ "$OK" = 1 ] && echo "SERVER_OK" || { echo "FATAL server down"; cat /tmp/srv.log; exit 1; }
export BASE_URL="http://127.0.0.1:$PORT"

# real screenshots of the actual repos (never flat colour approximations)
node shoot.mjs 2>&1 | tail -10
echo "ASSET_COUNT=$(ls assets/*.png 2>/dev/null | wc -l)"

mkdir -p out
for T in t1 t2 t3; do
  echo "======== $T ========"
  FR="frames_$T"
  rm -rf "$FR"
  node render_trend.mjs "$T" full 30 "$FR" 2>&1 \
    | grep -E "FONT_GATE|FONTS |INFO|FRAMES_DONE|FATAL|SCENE_ERR|PAGE_ERRORS|IMG_FAIL|RENDER_" | tail -12
  N=$(ls "$FR"/*.png 2>/dev/null | wc -l)
  echo "FRAMES_$T=$N"
  [ "$N" -eq 0 ] && { echo "FATAL no frames for $T"; continue; }

  # ---- VO track: each stem delayed to its scene start ----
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
print(' '.join(ins))
print(';'.join(filt) + ';' + ''.join(labs) +
      f"amix=inputs={len(labs)}:duration=longest:normalize=0,apad,atrim=0:{tl['total']},asetpts=N/SR/TB[out]")
print(tl['total'])
PY
  VO_IN=$(sed -n 1p /tmp/vo_$T.sh)
  VO_FX=$(sed -n 2p /tmp/vo_$T.sh)
  TOT=$(sed -n 3p /tmp/vo_$T.sh)
  echo "VO_TOTAL=${TOT}s"

  ffmpeg -y -loglevel error $VO_IN -filter_complex "$VO_FX" -map "[out]" \
    -c:a aac -b:a 192k -ar 48000 "out/${T}_vo.m4a" 2>&1 | tail -5
  if [ ! -s "out/${T}_vo.m4a" ]; then echo "FATAL vo mux failed for $T"; continue; fi
  echo "VO_DUR_$T=$(ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 "out/${T}_vo.m4a")"

  # contact sheet from the real rendered frames (proof, before PNGs are dropped)
  ffmpeg -y -loglevel error -i "$FR/f_%05d.png" \
    -vf "select='not(mod(n,40))',scale=216:384,tile=6x5" -frames:v 1 "out/${T}_sheet.jpg" 2>&1 | tail -3
  [ -s "out/${T}_sheet.jpg" ] && echo "SHEET_$T=$(stat -c%s "out/${T}_sheet.jpg") bytes"

  ffmpeg -y -loglevel error -framerate 30 -i "$FR/f_%05d.png" -i "out/${T}_vo.m4a" \
    -c:v libx264 -preset veryfast -crf 19 -pix_fmt yuv420p -profile:v high -level 4.1 \
    -r 30 -g 60 -movflags +faststart -c:a aac -b:a 192k -shortest \
    "out/${T}.mp4" 2>&1 | tail -5

  if [ -s "out/${T}.mp4" ]; then
    echo "MP4_$T=$(stat -c%s "out/${T}.mp4") bytes"
    ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,nb_frames \
      -show_entries format=duration -of default=nw=1 "out/${T}.mp4"
    ffprobe -v error -select_streams a:0 -show_entries stream=codec_name,channels,sample_rate -of default=nw=1 "out/${T}.mp4"
    rm -rf "$FR"   # keep the mp4, drop 1.2k PNGs
  else
    echo "FATAL encode failed for $T"
  fi
done

kill $SRV 2>/dev/null || true
echo "== deliverable =="
ls -lh out/ 2>/dev/null
rm -f reels_mp4.zip
( cd out && zip -q -9 ../reels_mp4.zip *.mp4 *.jpg 2>/dev/null ) && ls -lh reels_mp4.zip
echo DONE_RENDER
