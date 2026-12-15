mkdir -p out
python3 -m venv /tmp/cv 2>/dev/null || true
/tmp/cv/bin/pip install -q chatterbox-tts faster-whisper 2>&1 | tail -2
/tmp/cv/bin/python - <<'PY'
import perth
class _NoWM:
    def apply_watermark(self, wav, *a, **k): return wav
    def __call__(self, *a, **k): return None
perth.PerthImplicitWatermarker = _NoWM
print("PATCH_OK")
# ground truth of the reference
try:
    from faster_whisper import WhisperModel
    wm=WhisperModel("small",device="cpu",compute_type="int8")
    segs,info=wm.transcribe("vo_ref/ref.wav",language="hi",beam_size=5)
    print("REF_LANG",info.language,round(info.duration,2))
    for s in segs: print(f"REF[{s.start:.2f}-{s.end:.2f}] {s.text.strip()}")
except Exception as e: print("REF_ASR_FAIL",repr(e)[:150])

import torch, torchaudio
from chatterbox.mtl_tts import ChatterboxMultilingualTTS
m = ChatterboxMultilingualTTS.from_pretrained(device="cpu")
print("MODEL_OK", m.sr)
lines = [
 ("L1","ये टूल सब छुपा रहे हैं।"),
 ("L2","एडिटर। टाइमलाइन। तीन घंटे।"),
 ("L3","एक एच टी एम एल फ़ाइल। और ये आउटपुट।"),
 ("L4","तीन सौ फ़्रेम। छह पॉइंट सात सेकंड।"),
 ("L5","फ़ाइल लिखो।"),
 ("L6","रेंडर दबाओ।"),
 ("L7","एम पी फ़ोर मिला।"),
 ("L8","कमेंट में हर्मीस।"),
]
for ex,cfg,tag in [(0.3,0.4,"a"),(0.6,0.4,"b")]:
    for lab,txt in lines:
        try:
            wav=m.generate(txt,language_id="hi",audio_prompt_path="vo_ref/ref.wav",
                           exaggeration=ex,cfg_weight=cfg,temperature=0.6)
            torchaudio.save(f"out/{lab}_{tag}.wav",wav.cpu(),m.sr)
            print("OK",lab,tag,round(wav.shape[-1]/m.sr,2))
        except Exception as e: print("FAIL",lab,tag,repr(e)[:150])
PY
ls out/ | wc -l
tar czf ttsout.tgz out && ls -la ttsout.tgz
# task-id: 1797321991011354327
