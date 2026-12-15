mkdir -p out
python3 -m venv /tmp/dv 2>/dev/null || true
P=/tmp/dv/bin/pip
$P install -q "av<13" 2>&1|tail -1
$P install -q "git+https://github.com/codeprakhar25/dvitts@v1.0.0" 2>&1 | tail -5
echo "--- files ---"
ls -la ref_text.txt vo_ref/ref.wav
echo "--- clone on CPU ---"
/tmp/dv/bin/python - <<'PY'
import soundfile as sf, traceback, os
print("CWD", os.getcwd())
try:
    from dvitts import DviTTS
    tts = DviTTS.from_pretrained("prakharkhatri/dvitts", device="cpu")
    print("MODEL_OK")
    w, wsr = sf.read("vo_ref/ref.wav", dtype="float32")
    print("REF", len(w)/wsr, wsr)
    ref_text = open("ref_text.txt", encoding="utf-8").read().strip()
    print("REF_TEXT_LEN", len(ref_text))
    v = tts.voice(w, wsr, ref_text)
    print("VOICE_REG_OK")
    LINES = [("L1","ये टूल सब छुपा रहे हैं।"),
             ("L2","एडिटर। टाइमलाइन। तीन घंटे।"),
             ("L3","एक एच टी एम एल फ़ाइल। और ये आउटपुट।"),
             ("L4","तीन सौ फ़्रेम। छह पॉइंट सात सेकंड।"),
             ("L5","फ़ाइल लिखो।"),
             ("L6","रेंडर दबाओ।"),
             ("L7","एम पी फ़ोर मिला।"),
             ("L8","कमेंट में हर्मीस।")]
    for lab, txt in LINES:
        try:
            y, sr = tts.say(v, txt, lang="hi")
            sf.write(f"out/{lab}.wav", y, sr)
            print("OK", lab, round(len(y)/sr,2), sr)
        except Exception as e:
            print("LINE_FAIL", lab, repr(e)[:200])
except Exception as e:
    print("FAIL", repr(e)[:500]); traceback.print_exc()
PY
ls -la out/ 2>/dev/null
tar czf ttsout.tgz out 2>/dev/null; ls -la ttsout.tgz
# task-id: 1797323966504224906
