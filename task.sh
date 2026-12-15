mkdir -p out
python3 -m venv /tmp/iv 2>/dev/null || true
echo "=== FIX av (metadata_errors bug) ==="
/tmp/iv/bin/pip install -q -U "av>=14.0.0" 2>&1 | tail -2
/tmp/iv/bin/python -c "import av; print('AV', av.__version__)" 2>&1|tail -1
/tmp/iv/bin/pip install -q torch torchaudio transformers soundfile numpy faster-whisper 2>&1 | tail -2
/tmp/iv/bin/pip install -q "git+https://github.com/ai4bharat/IndicF5.git" 2>&1 | tail -4
/tmp/iv/bin/python -c "import indicf5; print('INDICF5_OK')" 2>&1|tail -3

echo "=== TRANSCRIBE ref for ref_text ==="
/tmp/iv/bin/python - <<'PY'
from faster_whisper import WhisperModel
m=WhisperModel("small",device="cpu",compute_type="int8")
segs,info=m.transcribe("vo_ref/ref.wav",language="hi",beam_size=5,vad_filter=True)
txt=" ".join(s.text.strip() for s in segs)
print("LANG",info.language,round(info.duration,2))
print("REF_TEXT<<<"+txt+">>>")
open("ref_text.txt","w").write(txt)
PY

echo "=== INDICF5 GENERATE ==="
/tmp/iv/bin/python - <<'PY'
import numpy as np, soundfile as sf, traceback
try:
    from transformers import AutoModel
    ref_text=open("ref_text.txt").read().strip()
    print("USING_REF_TEXT", ref_text[:80])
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
            a=np.array(a,dtype=np.float32)
            if a.max()>1.0: a=a/32768.0
            sf.write(f"out/{lab}.wav",a,24000)
            print("OK",lab,round(len(a)/24000,2))
        except Exception as e: print("FAIL",lab,repr(e)[:200])
except Exception as e:
    print("MODEL_FAIL",repr(e)[:300]); traceback.print_exc()
PY
ls -la out/ 2>/dev/null
tar czf ttsout.tgz out ref_text.txt && ls -la ttsout.tgz
# task-id: 1797322667605349675
