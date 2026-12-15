set -e
mkdir -p out
pip install -q kokoro-onnx soundfile numpy piper-tts chatterbox-tts 2>&1|tail -1
export HF_HUB_DISABLE_PROGRESS_BARS=1
LINE="ये टूल सब छुपा रहे हैं।"
# ---------- KOKORO ----------
python3 - <<'PY'
import os,urllib.request
for f,u in [("kokoro-v1.0.onnx","https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx"),
            ("voices-v1.0.bin","https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin")]:
    if not os.path.exists(f): urllib.request.urlretrieve(u,f)
print("models ok")
from kokoro_onnx import Kokoro
import soundfile as sf
k=Kokoro("kokoro-v1.0.onnx","voices-v1.0.bin")
line="ये टूल सब छुपा रहे हैं।"
for v in ["hf_alpha","hf_beta","hm_omega","hm_psi"]:
    try:
        s,sr=k.create(line,voice=v,lang="hi",speed=0.9)
        sf.write(f"out/kokoro_{v}.wav",s,sr); print("KOKORO_OUT",v,len(s)/sr)
    except Exception as e: print("KOKORO_FAIL",v,repr(e)[:120])
PY
# ---------- PIPER ----------
python3 - <<'PY'
import os,subprocess
try:
    import piper, json
    from piper.download_voices import download_voice
    print("piper voices available?")
    subprocess.run(["python3","-m","piper.download_voices","--help"],capture_output=True)
except Exception as e: print("PIPER_ERR",repr(e)[:150])
PY
# ---------- CHATTERBOX ----------
python3 - <<'PY'
try:
    from chatterbox.tts import ChatterboxTTS
    import torchaudio, torch
    m=ChatterboxTTS.from_pretrained(device="cpu")
    m.exaggeration=0.4; m.cfg_weight=0.4
    wav=m.generate("ये टूल सब छुपा रहे हैं।", temperature=0.6, exaggeration=0.4, cfg_weight=0.4)
    torchaudio.save("out/chatterbox.wav", wav.cpu(), m.sr)
    print("CHATTER_OUT", wav.shape[-1]/m.sr)
except Exception as e: print("CHATTER_FAIL",repr(e)[:200])
PY
ls -la out/
# task-id: 1797314877023601301
