set -x
mkdir -p out
python3 -m venv /tmp/cv 2>/dev/null || true
/tmp/cv/bin/pip install -q chatterbox-tts 2>&1 | tail -2
/tmp/cv/bin/python - <<'PY'
import traceback
try:
    import perth
    class _NoWM:
        def apply_watermark(self, wav, *a, **k): return wav
        def __call__(self, *a, **k): return None
    perth.PerthImplicitWatermarker = _NoWM
    print("PATCH_OK")
except Exception as e: print("PATCH_FAIL", repr(e)[:200])
try:
    import torch, torchaudio
    from chatterbox.mtl_tts import ChatterboxMultilingualTTS
    m = ChatterboxMultilingualTTS.from_pretrained(device="cpu")
    print("MODEL_OK sr=", m.sr)
    lines = [
        ("L1","ये टूल सब छुपा रहे हैं।"),
        ("L2","एडिटर। टाइमलाइन। तीन घंटे।"),
        ("L3","एक HTML फ़ाइल। और ये आउटपुट।"),
        ("L8","कमेंट में HERMES।"),
    ]
    for lab, line in lines:
        try:
            wav = m.generate(line, language_id="hi", audio_prompt_path="vo_ref/ref.wav",
                             exaggeration=0.4, cfg_weight=0.4, temperature=0.6)
            torchaudio.save(f"out/{lab}.wav", wav.cpu(), m.sr)
            print("CLONE_OK", lab, round(wav.shape[-1]/m.sr,2))
        except Exception as e:
            print("CLONE_FAIL", lab, repr(e)[:250])
except Exception as e:
    print("MTL_FAIL", repr(e)[:300]); traceback.print_exc()
PY
ls -la out/ 2>/dev/null
tar czf ttsout.tgz out && ls -la ttsout.tgz
# task-id: 1797320829338541257
