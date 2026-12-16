#!/usr/bin/env bash
# task_voice.sh - 1) ASR the voice master (what does it actually say?)
#                  2) slice a clean ref from it
#                  3) generate FRESH Hindi voice with IndicF5
set -uo pipefail
ROOT="$PWD"; P="$ROOT/r1pack"; OUT="$ROOT/out/voice"; mkdir -p "$OUT"
LOG="$OUT/voice.log"; : > "$LOG"
log(){ echo "$@" | tee -a "$LOG"; }

log "== env =="; python3 -V | tee -a "$LOG"
FF=$(command -v ffmpeg); FP=$(command -v ffprobe)
if [ -z "$FF" ]; then { sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg; } >/dev/null 2>&1; FF=$(command -v ffmpeg); FP=$(command -v ffprobe); fi
[ -z "$FF" ] && { log "FATAL no ffmpeg"; exit 1; }

MASTER="$P/VOICE-FINAL-1.10x.m4a"
[ -f "$MASTER" ] || { log "FATAL no master"; exit 1; }
log "MASTER dur=$($FP -v error -show_entries format=duration -of csv=p=0 "$MASTER")"

python3 -m venv venv-v
V="$ROOT/venv-v/bin"
$V/pip install -q --upgrade pip 2>&1 | tail -1
$V/pip install -q "av<13" faster-whisper soundfile numpy 2>&1 | tail -3
$V/python -c "import faster_whisper; print('FW_OK')" 2>&1 | tail -2

log "== 1) TRANSCRIBE the master: what does the voice actually say =="
$V/python - <<'PY' 2>&1 | tee -a "$LOG"
from faster_whisper import WhisperModel
m = WhisperModel("small", device="cpu", compute_type="int8")
segs, info = m.transcribe("r1pack/VOICE-FINAL-1.10x.m4a", language="hi", beam_size=5, vad_filter=True)
print("LANG", info.language, "DUR", round(info.duration,2))
for s in segs:
    print(f"[{s.start:6.2f} -> {s.end:6.2f}] {s.text.strip()}")
PY

log "== 2) slice a 12s ref + its text =="
$FF -y -loglevel error -ss 0 -t 12 -i "$MASTER" -ar 16000 -ac 1 "$OUT/ref.wav"
$V/python - <<'PY' 2>&1 | tee -a "$LOG"
from faster_whisper import WhisperModel
m = WhisperModel("small", device="cpu", compute_type="int8")
segs, info = m.transcribe("out/voice/ref.wav", language="hi", beam_size=5, vad_filter=True)
txt = " ".join(s.text.strip() for s in segs)
open("out/voice/ref_text.txt","w").write(txt)
print("REF_TEXT<<<"+txt+">>>")
PY

log "== 3) IndicF5 fresh voice =="
$V/pip install -q torch torchaudio --index-url https://download.pytorch.org/whl/cpu 2>&1 | tail -2
$V/pip install -q transformers soundfile 2>&1 | tail -2
$V/python - <<'PY' 2>&1 | tee -a "$LOG"
import numpy as np, soundfile as sf, os, traceback
try:
    from transformers import AutoModel
    ref_text = open("out/voice/ref_text.txt").read().strip()
    print("REF_TEXT_USED:", ref_text[:90])
    model = AutoModel.from_pretrained("ai4bharat/IndicF5", trust_remote_code=True)
    print("MODEL_OK")
    lines = [("L1","ये टूल सब छुपा रहे हैं।"),
             ("L2","एडिटर। टाइमलाइन। तीन घंटे।"),
             ("L3","एक HTML फ़ाइल। और ये आउटपुट।"),
             ("L4","तीन सौ फ़्रेम। छह पॉइंट सात सेकंड।"),
             ("L5","फ़ाइल लिखो। रेंडर दबाओ। MP4 मिला।"),
             ("L6","पूरा सेटअप कैप्शन में है।")]
    for lab, txt in lines:
        try:
            a = model(txt, ref_audio_path="out/voice/ref.wav", ref_text=ref_text)
            a = np.array(a, dtype=np.float32)
            if a.max() > 1.0: a = a/32768.0
            sf.write(f"out/voice/{lab}.wav", a, 24000)
            print("WROTE", lab, round(len(a)/24000,2), "s")
        except Exception as e:
            print("LINE_FAIL", lab, repr(e)[:200])
except Exception as e:
    print("F5_FAIL", repr(e)[:400]); traceback.print_exc()
PY

log "== files =="; ls -la "$OUT" | tee -a "$LOG"
echo VOICE_TASK_DONE
# task-id: 1797415168554320458
