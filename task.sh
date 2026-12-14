#!/usr/bin/env bash
# task_r1.sh - render OUR reel 1 with the real HyperFrames engine, then measure VO,
# mux audio, and extract frames. Everything absolute-path. No cd+redirect traps.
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

log "== VO durations =="
: > "$P/vo_dur.txt"
for f in "$P"/videos/*.mp3; do
  d=$("$FP" -v error -show_entries format=duration -of csv=p=0 "$f")
  b=$(basename "$f" .mp3)
  echo "$b $d" >> "$P/vo_dur.txt"
  log "VO $b $d"
done

log "== timeline =="
python3 "$P/gen_timeline.py" 2>&1 | tee -a "$LOG"
cat "$P/timeline_r1.json" | head -40 | tee -a "$LOG"

log "== hyperframes render our composition =="
mkdir -p "$ROOT/r1proj"
cp "$P/R1.html" "$ROOT/r1proj/index.html"
cp -r "$P/assets" "$ROOT/r1proj/assets"
cp -r "$P/fonts" "$ROOT/r1proj/fonts"
cp "$P/timeline_r1.json" "$ROOT/r1proj/timeline_r1.json"
cat > "$ROOT/r1proj/meta.json" <<'JSON'
{"id":"r1","name":"reel1","createdAt":"2026-12-14T00:00:00.000Z"}
JSON
cat > "$ROOT/r1proj/package.json" <<'JSON'
{"name":"r1","private":true,"type":"module","scripts":{
 "dev":"npx --yes hyperframes@0.10.44 preview",
 "check":"npx --yes hyperframes@0.10.44 check",
 "render":"npx --yes hyperframes@0.10.44 render"}}
JSON
( cd "$ROOT/r1proj" && timeout 900 npm run render >> "$LOG" 2>&1 )
log "RENDER_RC=$?"

V=$(find "$ROOT/r1proj" -name '*.mp4' -size +5k | head -1)
log "VIDEO=$V"
if [ -z "${V:-}" ]; then
  log "FATAL no video"; tail -60 "$LOG"; exit 1
fi
cp "$V" "$OUT/r1_video_only.mp4"
"$FP" -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,nb_frames \
  -show_entries format=duration -of default=nw=1 "$OUT/r1_video_only.mp4" | tee -a "$LOG"

log "== frames =="
D=$("$FP" -v error -show_entries format=duration -of csv=p=0 "$OUT/r1_video_only.mp4")
i=0
for frac in 0 1 2 3 4 5 6 7 8 9 10 11; do
  T=$(python3 -c "print(round($D*$frac/12,2))")
  "$FF" -y -loglevel error -ss "$T" -i "$OUT/r1_video_only.mp4" -frames:v 1 "$OUT/f$i.png"
  i=$((i+1))
done
"$FF" -y -loglevel error -i "$OUT/r1_video_only.mp4" -vf "select='not(mod(n\,12))',scale=300:-1,tile=4x3" \
  -frames:v 1 "$OUT/contact.jpg"

log "== mux VO =="
python3 "$P/mux_vo.py" "$OUT/r1_video_only.mp4" "$P/videos" "$P/timeline_r1.json" "$OUT/r1_final.mp4" 2>&1 | tee -a "$LOG"
if [ -f "$OUT/r1_final.mp4" ]; then
  "$FP" -v error -show_entries format=duration -show_entries stream=codec_type,width,height \
    -of default=nw=1 "$OUT/r1_final.mp4" | tee -a "$LOG"
  cp "$OUT/r1_final.mp4" "$OUT/r1_deliver.mp4"
fi

ls -la "$OUT" | tee -a "$LOG"
cd "$ROOT/out" && zip -qr "$ROOT/r1.zip" assets
log "ZIP=$(stat -c%s "$ROOT/r1.zip" 2>/dev/null || echo 0)"
log "== DONE =="
# task-id: 1797276042694881246
