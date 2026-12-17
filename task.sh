#!/usr/bin/env bash
# task_render1.sh - render R1.html frames and encode the video-only MP4.
# Fix: the renderer writes f_01314.png style names, so encode with a glob
# pattern instead of %05d.png. Voice is muxed separately when available.
set -uo pipefail
ROOT="$PWD"; P="$ROOT/r1pack"; OUT="$ROOT/out/reel1"; mkdir -p "$OUT"
LOG="$OUT/render1.log"; : > "$LOG"
log(){ echo "$@" | tee -a "$LOG"; }

FF=$(command -v ffmpeg)
[ -z "$FF" ] && { sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg; FF=$(command -v ffmpeg); }
command -v node || { log "FATAL no node"; exit 1; }
command -v chromium || command -v chromium-browser || sudo apt-get install -y -qq chromium 2>/dev/null || true

cd "$P"
npm install -q puppeteer-core 2>&1 | tail -1
CHROME=$(command -v chromium || command -v chromium-browser || echo /usr/bin/chromium)
CHROME_BIN="$CHROME" node render_r1.mjs frames 30 "$OUT/frames" 2>&1 | tail -8
NFR=$(ls "$OUT"/frames/f_*.png 2>/dev/null | wc -l); log "FRAMES=$NFR"
[ "$NFR" -lt 10 ] && { log "FATAL too few frames"; exit 1; }

log "== encode (glob pattern) =="
$FF -y -loglevel error -pattern_type glob -framerate 30 -i "$OUT/frames/f_*.png" \
  -c:v libx264 -pix_fmt yuv420p -crf 16 -preset medium "$OUT/reel1_video_only.mp4"
$FF -v error -show_entries format=duration,size -of default=nw=1 "$OUT/reel1_video_only.mp4" | tee -a "$LOG"
$FF -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate -of csv=p=0 "$OUT/reel1_video_only.mp4" | tee -a "$LOG"
echo RENDER1_DONE
# task-id: 1797491565276251294
