#!/usr/bin/env bash
# task_voice3.sh - generate the 12 reel-2 Hindi lines with edge-tts (free
# Microsoft neural voices, no auth). IndicF5 on cpu produced constant-DC audio.
set -uo pipefail
ROOT="$PWD"; OUT="$ROOT/out/voice4"; mkdir -p "$OUT"
LOG="$OUT/voice3.log"; : > "$LOG"
log(){ echo "$@" | tee -a "$LOG"; }

PY=""
if command -v uv >/dev/null; then
  uv venv -p 3.10 "$ROOT/venv-v3" 2>&1 | tail -1
  PY="$ROOT/venv-v3/bin/python"
else
  python3 -m venv "$ROOT/venv-v3" 2>&1 | tail -1
  PY="$ROOT/venv-v3/bin/python"
fi
log "PY=$PY"
"$PY" -m pip install -q edge-tts 2>&1 | tail -2

FF=$(command -v ffmpeg); [ -z "$FF" ] && { sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg; FF=$(command -v ffmpeg); }

"$PY" - "$OUT" <<'PY' 2>&1 | tee -a "$LOG"
import asyncio, subprocess, sys, os
import edge_tts

OUT = sys.argv[1]
VOICE = "hi-IN-MadhurNeural"
LINES = [
 ("L01", "एजेंट को ब्राउज़र चलाना हो, तो पहला खयाल क्या आता है? कुकीज़ एक्सपोर्ट करना?"),
 ("L02", "उसकी ज़रूरत ही नहीं। ओपन सी एल आई तुम्हारे लॉग इन किए हुए क्रोम से सीधे बात करता है।"),
 ("L03", "एक छोटा एक्सटेंशन, और एक लोकल डेमन। बस।"),
 ("L04", "सौ सत्तर से ज़्यादा साइट्स के एडेप्टर पहले से हैं। रेडिट, एक्स, झीहू, यूट्यूब।"),
 ("L05", "और अगर साइट की कोई कमांड नहीं? तो ब्राउज़र प्रिमिटिव्स से कोई भी पेज चलाओ।"),
 ("L06", "क्लिक, टाइप, फ़ॉर्म भरो, डेटा निकालो, स्क्रीनशॉट लो।"),
 ("L07", "हर कमांड जेसन देती है। ओके ट्रू, या ओके फ़ॉल्स। एजेंट के लिए ठीक-ठाक।"),
 ("L08", "फिर यही रोज़ का काम बन जाता है।"),
 ("L09", "जो काम तुम ब्राउज़र में करते हो, वो कमांड बन जाता है।"),
 ("L10", "क्योंकि एजेंट को पिक्सल नहीं, इंटरफ़ेस चाहिए।"),
 ("L11", "इसलिए अगली बार कुकीज़ मत ढूँढो। ब्राउज़र को ही टूल बनाओ।"),
 ("L12", "पूरा सेटअप कैप्शन में है।"),
]

async def one(tag, text):
    mp3 = os.path.join(OUT, tag + ".mp3")
    wav = os.path.join(OUT, tag + ".wav")
    c = edge_tts.Communicate(text, VOICE, rate="+25%")
    await c.save(mp3)
    subprocess.run(["ffmpeg","-y","-loglevel","error","-i",mp3,"-ar","24000","-ac","1",wav], check=True)
    return wav

async def main():
    for tag, text in LINES:
        await one(tag, text)
        print("GEN", tag)
asyncio.run(main())
PY

log "== verify =="
for f in "$OUT"/L*.wav; do
  [ -f "$f" ] || continue
  D=$($FF -i "$f" -af volumedetect -f null - 2>&1 | grep -o "mean_volume: .*" | head -1)
  log "$(basename "$f") $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f")s $D"
done
log VOICE4_TASK_DONE
# task-id: 1797534181954941162
