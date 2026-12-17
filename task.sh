#!/usr/bin/env bash
# task_readref.sh - OCR the reference images (Hindi+English) and transcribe the
# reference videos (audio + on-screen text), so we understand exactly what the
# user is showing us, despite phone-side vision quota being exhausted.
set -uo pipefail
ROOT="$PWD"; IN="$ROOT/refinput"; OUT="$ROOT/out/readref"; mkdir -p "$OUT"
LOG="$OUT/readref.log"; : > "$LOG"
log(){ echo "$@" | tee -a "$LOG"; }

log "== env =="
FF=$(command -v ffmpeg); FP=$(command -v ffprobe)
if [ -z "$FF" ]; then { sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg; } >/dev/null 2>&1; FF=$(command -v ffmpeg); FP=$(command -v ffprobe); fi
log "FFMPEG=$FF"

log "== install OCR =="
sudo apt-get install -y -qq tesseract-ocr tesseract-ocr-hin tesseract-ocr-eng >/dev/null 2>&1 || true
which tesseract && tesseract --version | head -1
TESS_HAVE=$?

log "== OCR the 8 images =="
i=1
for f in "$IN"/img*.jpg; do
  [ -f "$f" ] || continue
  log "---- img$i ----"
  if [ "$TESS_HAVE" = 0 ]; then
    tesseract "$f" "$OUT/ocr$i" -l hin+eng --psm 6 2>/dev/null
    echo "== OCR img$i =="
    cat "$OUT/ocr$i.txt" 2>/dev/null
  fi
  i=$((i+1))
done

log "== python ASR =="
python3 -m venv venv-a 2>/dev/null || true
V="$ROOT/venv-a/bin"
$V/pip install -q --upgrade pip 2>&1 | tail -1
$V/pip install -q "av<13" faster-whisper soundfile 2>&1 | tail -2

log "== transcribe ref videos (audio) =="
for v in ref1 ref2; do
  log "---- $v audio ----"
  [ -f "$IN/$v.mp4" ] || { log "no $v.mp4"; continue; }
  $FF -y -loglevel error -i "$IN/$v.mp4" -vn -ac 1 -ar 16000 "$OUT/$v.wav"
  $V/python - "$v" <<'PY' 2>&1 | tee -a "$LOG"
import sys
from faster_whisper import WhisperModel
v = sys.argv[1]
m = WhisperModel("small", device="cpu", compute_type="int8")
segs, info = m.transcribe(f"out/readref/{v}.wav", beam_size=5, vad_filter=True)
print(f"== {v} AUDIO TRANSCRIPT ==")
for s in segs:
    print(f"[{s.start:5.1f}-{s.end:5.1f}] {s.text.strip()}")
PY
done

log "== on-screen text via OCR frames =="
mkdir -p "$OUT/vframes"
for v in ref1 ref2; do
  [ -f "$IN/$v.mp4" ] || continue
  D=$($FP -v error -show_entries format=duration -of csv=p=0 "$IN/$v.mp4")
  log "---- $v video $D s ----"
  N=8
  for k in $(seq 0 $((N-1))); do
    T=$(python3 -c "print(round($D*$k/$N,2))")
    $FF -y -loglevel error -ss "$T" -i "$IN/$v.mp4" -frames:v 1 "$OUT/vframes/${v}_$k.png"
    if [ "$TESS_HAVE" = 0 ]; then
      echo "==== $v frame $k @${T}s ===="
      tesseract "$OUT/vframes/${v}_$k.png" stdout -l hin+eng --psm 6 2>/dev/null | grep -v '^\s*$' | head -20
    fi
  done
done

log "== done =="
find "$OUT" -type f | wc -l | tee -a "$LOG"
echo READREF_DONE
# task-id: 1797432850579993020
# task-id: 1797474241322061340
