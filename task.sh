mkdir -p out
python3 -m venv /tmp/iv 2>/dev/null || true
P=/tmp/iv/bin/pip
$P install -q "av<13" faster-whisper 2>&1 | tail -2
/tmp/iv/bin/python -c "import av,faster_whisper; print('AV',av.__version__,'FW_OK')" 2>&1|tail -2
$P install -q torch torchaudio transformers soundfile numpy 2>&1 | tail -2
/tmp/iv/bin/python -c "import transformers; print('TF',transformers.__version__)" 2>&1|tail -1

echo "=== STEP 1: ref_text via ASR ==="
/tmp/iv/bin/python - <<'PY'
try:
    from faster_whisper import WhisperModel
    m=WhisperModel("small",device="cpu",compute_type="int8")
    segs,info=m.transcribe("vo_ref/ref.wav",language="hi",beam_size=5,vad_filter=True)
    txt=" ".join(s.text.strip() for s in segs)
    print("LANG",info.language,"DUR",round(info.duration,2))
    print("REF_TEXT<<<"+txt+">>>")
    open("ref_text.txt","w").write(txt)
except Exception as e:
    print("ASR_FAIL",repr(e)[:300])
PY

echo "=== STEP 2: IndicF5 via transformers trust_remote_code ==="
/tmp/iv/bin/python - <<'PY'
import numpy as np, soundfile as sf, traceback, os
if not os.path.exists("ref_text.txt"):
    print("NO_REF_TEXT_ABORT"); raise SystemExit
ref_text=open("ref_text.txt").read().strip()
print("REF_TEXT_USED:", ref_text[:100])
try:
    from transformers import AutoModel
    model=AutoModel.from_pretrained("ai4bharat/IndicF5",trust_remote_code=True)
    print("MODEL_OK")
    lines=[("L1","ये टूल सब छुपा रहे हैं।"),
           ("L2","एडिटर। टाइमलाइन। तीन घंटे।"),
           ("L3","एक एच टी एम एल फ़ाइल। और ये आउटपुट।"),
           ("L4","तीन सौ फ़्रेम। छह पॉइंट सात सेकंड।"),
           ("L5","फ़ाइल लिखो।"),("L6","रेंडर दबाओ।"),
           ("L7","एम पी फ़ोर मिला।"),("L8","कमेंट में हर्मीस।")]
    for lab,txt in lines:
        try:
            a=model(txt,ref_audio_path="vo_ref/ref.wav",ref_text=ref_text)
            a=np.array(a,dtype=np.float32).flatten()
            if a.max()>1.5: a=a/32768.0
            sf.write(f"out/{lab}.wav",a,24000)
            print("OK",lab,round(len(a)/24000,2))
        except Exception as e: print("FAIL",lab,repr(e)[:200])
except Exception as e:
    print("MODEL_FAIL",repr(e)[:400]); traceback.print_exc()
PY
ls -la out/ 2>/dev/null
tar czf ttsout.tgz out ref_text.txt 2>/dev/null; ls -la ttsout.tgz
# task-id: 1797323037699303235
