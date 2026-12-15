mkdir -p out
python3 -m venv /tmp/dv 2>/dev/null || true
P=/tmp/dv/bin/pip
$P install -q "av<13" 2>&1|tail -1
$P install -q "git+https://github.com/codeprakhar25/dvitts@v1.0.0" 2>&1 | tail -8
echo "--- import ---"
/tmp/dv/bin/python -c "import dvitts; print('DVITTS_OK')" 2>&1|tail -3
echo "--- CLI ---"
/tmp/dv/bin/dvitts --list-voices 2>&1 | head -25
echo "--- CLONE on CPU ---"
/tmp/dv/bin/python - <<'PY'
import soundfile as sf, numpy as np, traceback
try:
    from dvitts import DviTTS
    tts = DviTTS.from_pretrained("prakharkhatri/dvitts", device="cpu")
    print("MODEL_OK")
    w, wsr = sf.read("vo_ref/ref.wav", dtype="float32")
    ref_text = open("ref_text.txt").read().strip()
    print("REF_TEXT", ref_text[:70])
    v = tts.voice(w, wsr, ref_text)
    print("VOICE_REG_OK")
    for lab, txt in [("L1","ये टूल सब छुपा रहे हैं।"),("L2","एडिटर। टाइमलाइन। तीन घंटे।"),
                     ("L3","एक एच टी एम एल फ़ाइल। और ये आउटपुट।"),("L8","कमेंट में हर्मीस।")]:
        y, sr = tts.say(v, txt)
        sf.write(f"out/{lab}.wav", y, sr)
        print("OK", lab, round(len(y)/sr,2))
except Exception as e:
    print("FAIL", repr(e)[:400]); traceback.print_exc()
PY
ls -la out/ 2>/dev/null
tar czf ttsout.tgz out 2>/dev/null; ls -la ttsout.tgz
# task-id: 1797323512806329417
