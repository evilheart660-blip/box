set -uo pipefail
W="${BOX_ROOT:-$GITHUB_WORKSPACE/work}"
V="$W/voice"
OUT="$W/vo2"
mkdir -p "$OUT"

echo "=== PATHS ==="
echo "W=$W"
[ -f "$V/ref_bunty.mp3" ] || { echo "FATAL_NO_REF"; ls -la "$W"; exit 9; }

# ---------- deps ----------
if ! command -v ffmpeg >/dev/null 2>&1; then
  (sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg) >/dev/null 2>&1
fi
command -v ffmpeg >/dev/null || { echo FFMPEG_FAIL; exit 1; }

echo "=== PYTHON ==="
python3 -V
pip install -q --no-input chatterbox-tts 2>&1 | tail -5
python3 -c "import chatterbox; print('CHATTERBOX_OK')" || { echo "CHATTERBOX_INSTALL_FAIL"; exit 2; }

echo "=== REF ==="
ffprobe -v error -show_entries format=duration:stream=sample_rate,channels -of default=nw=1 "$V/ref_bunty.mp3"

echo "=== SYNTH (Chatterbox, Bunty clone, Devanagari) ==="
cat > /tmp/syn.py <<'PY'
import os
os.environ.setdefault("HF_HUB_DISABLE_TELEMETRY","1")
import numpy as np, soundfile as sf
from chatterbox.mtl_tts import ChatterboxMultilingualTTS

REF="/home/runner/work/box/box/work/voice/ref_bunty.mp3"
OUT="/home/runner/work/box/box/work/vo2"

LINES=[
 ("l01","हर ऐप एक ख़याल से शुरू होता है।"),
 ("l02","काग़ज़ पर नहीं। स्क्रीन पर।"),
 ("l03","शुरू में सिर्फ़ एक ख़ाली फ़ाइल।"),
 ("l04","फिर पहला बटन। जो सच में कुछ करता है।"),
 ("l05","डिज़ाइन बाद में आता है। पहले चीज़ काम करती है।"),
 ("l06","हर बग एक सवाल है। जवाब कोड में मिलता है।"),
 ("l07","टेस्ट पास। तभी भरोसा।"),
 ("l08","और फिर वो पल। जब कोई दूसरा उसे खोलता है।"),
 ("l09","कोई ऐप कभी पूरा नहीं होता। बस शिप हो जाता है।"),
]
print("loading model...", flush=True)
m=ChatterboxMultilingualTTS.from_pretrained(device="cpu")
print("loaded sr=",m.sr, flush=True)
for tag,txt in LINES:
    wav=m.generate(txt, language_id="hi", audio_prompt_path=REF, exaggeration=0.5, cfg_weight=0.5)
    arr=wav.squeeze(0).detach().cpu().numpy() if hasattr(wav,"detach") else np.asarray(wav).squeeze()
    p=os.path.join(OUT,tag+".wav")
    sf.write(p, arr, m.sr)
    print(f"SAVED {tag} secs={len(arr)/m.sr:.3f}", flush=True)
print("SYNTH_DONE", flush=True)
PY
python3 /tmp/syn.py 2>&1 | grep -E "loading|loaded|SAVED|SYNTH_DONE|Error|error" | tail -20

N=$(ls "$OUT"/l*.wav 2>/dev/null | wc -l)
echo "VO_LINES $N"
[ "$N" -ge 9 ] || { echo "SYNTH_FAIL lines=$N"; exit 3; }

echo "=== CUE TABLE ==="
python3 - <<'PY'
import subprocess, json, os
OUT="/home/runner/work/box/box/work/vo2"
durs=[]
for i in range(1,10):
    p=os.path.join(OUT,f"l{i:02d}.wav")
    d=float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",p]).strip())
    durs.append(d)
    print(f"L{i:02d} {d:.3f}s")
GAP=0.28
t=0.0; cues=[]
for i,d in enumerate(durs,1):
    cues.append({"line":f"L{i:02d}","start":round(t,3),"end":round(t+d,3)})
    t+=d+GAP
total=t-GAP
print(f"TOTAL_VO {total:.3f}")
json.dump({"cues":cues,"total":round(total,3)}, open(os.path.join(OUT,"cues.json"),"w"), indent=1)
print(json.dumps(cues[:2]))
PY

echo "=== CONCAT VO ==="
cd "$OUT"
: > list.txt
for i in 1 2 3 4 5 6 7 8 9; do echo "file 'l0$i.wav'" >> list.txt; done
ffmpeg -hide_banner -loglevel error -f concat -safe 0 -i list.txt -c:a libmp3lame -q:a 4 vo_full.mp3 -y
[ -s vo_full.mp3 ] || { echo "CONCAT_FAIL"; exit 4; }
echo "VO_FULL $(ffprobe -v error -show_entries format=duration -of csv=p=0 vo_full.mp3)"
ls -la vo_full.mp3 cues.json

echo "=== PACK ==="
cd "$W" && rm -f vo2.zip && zip -q vo2.zip vo2/vo_full.mp3 vo2/cues.json vo2/l0*.wav
ls -la vo2.zip
echo "VO_ZIP_OK"
echo "=== DONE ==="
# task-id: 1796727978024252961
