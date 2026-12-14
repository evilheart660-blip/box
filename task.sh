#!/usr/bin/env bash
# task_hf4.sh — init HyperFrames, dump the whole scaffold, render the default
# composition, extract real frames. Absolute paths only; no cd+redirect traps.
set -uo pipefail
ROOT="$PWD"
OUT="$ROOT/out/assets"
mkdir -p "$OUT"
LOG="$OUT/render.log"
: > "$LOG"

echo "== env ==" | tee -a "$LOG"
node -v | tee -a "$LOG"
CHROME=$(command -v chromium-browser || command -v chromium || command -v google-chrome || true)
export CHROME_BIN="$CHROME" PUPPETEER_SKIP_DOWNLOAD=1
echo "CHROME=$CHROME" | tee -a "$LOG"
if ! command -v ffmpeg >/dev/null 2>&1; then
  { sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg; } >/dev/null 2>&1 || true
fi
echo "FFMPEG=$(command -v ffmpeg)" | tee -a "$LOG"

echo "== init ==" | tee -a "$LOG"
npx --yes hyperframes@latest init hfdemo --non-interactive --skip-skills --resolution portrait >> "$LOG" 2>&1

echo "== scaffold files ==" | tee -a "$LOG"
for f in hyperframes.json meta.json package.json index.html; do
  echo "===== FILE: $f =====" >> "$LOG"
  cat "$ROOT/hfdemo/$f" >> "$LOG" 2>&1
  echo >> "$LOG"
done

echo "== render ==" | tee -a "$LOG"
( cd "$ROOT/hfdemo" && timeout 600 npm run render >> "$LOG" 2>&1 )
echo "RENDER_RC=$?" | tee -a "$LOG"

V=$(find "$ROOT/hfdemo" -name '*.mp4' -size +5k | head -1)
echo "VIDEO=$V" | tee -a "$LOG"
if [ -n "${V:-}" ]; then
  cp "$V" "$OUT/hf_render.mp4"
  ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,nb_frames \
    -show_entries format=duration -of default=nw=1 "$OUT/hf_render.mp4" | tee -a "$LOG"
  D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT/hf_render.mp4")
  i=0
  for frac in 0 1 2 3 4 5; do
    T=$(python3 -c "print(round($D*$frac/6,2))")
    ffmpeg -y -loglevel error -ss "$T" -i "$OUT/hf_render.mp4" -frames:v 1 "$OUT/hf_f$i.png"
    i=$((i+1))
  done
  ffmpeg -y -loglevel error -i "$OUT/hf_render.mp4" -vf "select='not(mod(n\,20))',scale=360:-1,tile=4x3" \
    -frames:v 1 "$OUT/hf_sheet.jpg"
fi
ls -la "$OUT" | tee -a "$LOG"

cd "$ROOT/out" && zip -qr "$ROOT/hf4.zip" assets
echo "ZIP=$(stat -c%s "$ROOT/hf4.zip" 2>/dev/null || echo 0)"
echo "== DONE =="
# task-id: 1797273376088192033
