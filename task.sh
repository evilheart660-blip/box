mkdir -p out
echo "=== KOKORO (fresh venv) ==="
python3 -m venv /tmp/kv 2>/dev/null || true
/tmp/kv/bin/pip install -q kokoro-onnx soundfile 2>&1|tail -2
python3 - <<'PY'
import os,urllib.request
for f,u in [("kokoro-v1.0.onnx","https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx"),
            ("voices-v1.0.bin","https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin")]:
    if not os.path.exists(f): urllib.request.urlretrieve(u,f); print("got",f,os.path.getsize(f))
PY
/tmp/kv/bin/python - <<'PY'
from kokoro_onnx import Kokoro
import soundfile as sf
k=Kokoro("kokoro-v1.0.onnx","voices-v1.0.bin")
line="ये टूल सब छुपा रहे हैं।"
for v in ["hf_alpha","hf_beta","hm_omega","hm_psi"]:
    try:
        s,sr=k.create(line,voice=v,lang="hi",speed=0.85)
        sf.write(f"out/kokoro_{v}.wav",s,sr); print("KOK",v,round(len(s)/sr,2))
    except Exception as e: print("KOKFAIL",v,repr(e)[:120])
PY
echo "=== CHATTERBOX CLONE from user's sample ==="
python3 -m venv /tmp/cv 2>/dev/null || true
/tmp/cv/bin/pip install -q chatterbox-tts 2>&1|tail -2
/tmp/cv/bin/python - <<'PY'
try:
    import torch, torchaudio
    from chatterbox.tts import ChatterboxTTS
    m=ChatterboxTTS.from_pretrained(device="cpu")
    for ex,lab in [(0.4,"x04"),(0.7,"x07")]:
        wav=m.generate("ये टूल सब छुपा रहे हैं।", audio_prompt_path="vo_ref/ref.wav",
                       temperature=0.6, exaggeration=ex, cfg_weight=0.4)
        torchaudio.save(f"out/chatter_clone_{lab}.wav", wav.cpu(), m.sr)
        print("CHAT",lab,round(wav.shape[-1]/m.sr,2))
except Exception as e:
    print("CHATFAIL",repr(e)[:300])
PY
ls -la out/
tar czf ttsout.tgz out && ls -la ttsout.tgz
# task-id: 1797315455226141873
