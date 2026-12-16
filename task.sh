#!/usr/bin/env bash
# task_r1b.sh - render R1b.html (light ground, 48s, 13 scenes), mux the locked
# 47.77s voice master 1:1 (scene boundaries follow its silence map), encode MP4.
set -uo pipefail
ROOT="$PWD"
P="$ROOT/r1pack"
OUT="$ROOT/out/assets"
mkdir -p "$OUT"
LOG="$OUT/render.log"
: > "$LOG"
log(){ echo "$@" | tee -a "$LOG"; }

log "== env =="
node -v | tee -a "$LOG"
if ! command -v ffmpeg >/dev/null 2>&1; then
  { sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg; } >/dev/null 2>&1 || true
fi
FF=$(command -v ffmpeg); FP=$(command -v ffprobe)
log "FFMPEG=$FF"

CHROME=$(command -v chromium-browser || command -v chromium || command -v google-chrome || true)
log "CHROME=$CHROME"
[ -z "$CHROME" ] && { log "FATAL no chrome"; exit 1; }
export CHROME_BIN="$CHROME"
export PUPPETEER_SKIP_DOWNLOAD=1
npm i --no-audit --no-fund puppeteer-core@23 >/dev/null 2>&1
log "PPTR_OK"

# project dir: R1b.html becomes index.html so the existing renderer serves it
rm -rf r1proj && mkdir -p r1proj
cp "$P/R1b.html" r1proj/index.html
cp "$P/R1b.html" r1proj/R1.html
cp -r "$P/assets" r1proj/assets
cp -r "$P/fonts" r1proj/fonts
cp -r "$P/vendor" r1proj/vendor
cp "$P/render_r1.mjs" r1proj/render.mjs
cd r1proj
FR=frames_r1
rm -rf "$FR"
node render.mjs frames 30 "$FR" 2>&1 | grep -E "FONT_GATE|FONTS |INFO|FRAMES_DONE|FR |FATAL|SCENE_ERR|PAGE_ERRORS|IMG_FAIL|RENDER_" | tail -25
N=$(ls "$FR"/*.png 2>/dev/null | wc -l)
log "FRAMES=$N"
[ "$N" -eq 0 ] && { log "FATAL no frames"; exit 1; }

# ---- encode video-only ----
$FF -y -loglevel error -framerate 30 -i "$FR/f_%05d.png" -c:v libx264 -preset medium -crf 16 \
  -pix_fmt yuv420p -movflags +faststart "$OUT/r1b_video_only.mp4"
log "ENCODED $(du -h "$OUT/r1b_video_only.mp4" | cut -f1)"

# ---- mux the locked voice master 1:1 ----
$FF -y -loglevel error -i "$OUT/r1b_video_only.mp4" -i "$P/VOICE-FINAL-1.10x.m4a" \
  -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -shortest "$OUT/r1b_final.mp4"
log "MUXED"
$FP -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,nb_frames \
  -show_entries format=duration -of default=nw=1 "$OUT/r1b_final.mp4" | tee -a "$LOG"

# ---- contact sheet ----
$FF -y -loglevel error -i "$OUT/r1b_final.mp4" -vf "select='not(mod(n\,12))',scale=300:-1,tile=4x3" \
  -frames:v 1 "$OUT/r1b_contact.jpg"
log "SHEET_OK"

# ---- gate numbers ----
$FP -v error -show_entries format=duration -of csv=p=0 "$OUT/r1b_final.mp4"
# task-id: 1797390151934416711
