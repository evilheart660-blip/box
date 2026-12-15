mkdir -p out
pip install -q kokoro-onnx soundfile 2>&1 | tail -3
python3 -c "import kokoro_onnx; print('IMPORT_OK')" || echo "IMPORT_FAIL"
python3 - <<'PY'
import os,urllib.request
for f,u in [("kokoro-v1.0.onnx","https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx"),
            ("voices-v1.0.bin","https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin")]:
    if not os.path.exists(f):
        urllib.request.urlretrieve(u,f)
    print("got",f,os.path.getsize(f))
from kokoro_onnx import Kokoro
import soundfile as sf
k=Kokoro("kokoro-v1.0.onnx","voices-v1.0.bin")
print("STYLES", len(k.get_voices()))
line="ये टूल सब छुपा रहे हैं।"
for v in ["hf_alpha","hf_beta","hm_omega","hm_psi"]:
    for sp in (0.85,):
        try:
            s,sr=k.create(line,voice=v,lang="hi",speed=sp)
            p=f"out/kokoro_{v}_{sp}.wav"; sf.write(p,s,sr); print("OUT",p,round(len(s)/sr,2))
        except Exception as e: print("FAIL",v,sp,repr(e)[:140])
PY
ls -la out/ 2>/dev/null
tar czf ttsout.tgz out 2>/dev/null && ls -la ttsout.tgz
# task-id: 1797315131829068008
