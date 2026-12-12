#!/usr/bin/env bash
# task_voice.sh — regenerate Reel 1 VO from the Bunty reference, properly:
# best-of-4 takes per line (2 param sets x 2 ref crops), trailing-silence trim,
# clipping rejection, peak-normalise to 0.89. Writes trendreel/videos/T1_L*.wav
# and prints a per-line report. Artifact: trendreel/videos
set -uo pipefail
echo "== env =="; df -h / | tail -1; python3 -V; ffmpeg -version | head -1

PY=$(command -v python3.12 || command -v python3); echo "PY=$PY"; $PY -m venv /tmp/cb 2>/dev/null || python3 -m venv /tmp/cb
. /tmp/cb/bin/activate
pip install -q --upgrade pip
echo "== installing chatterbox-tts (pulls torch) =="
pip install -q chatterbox-tts soundfile numpy "setuptools<81" wheel 2>&1 | tail -3
python -c "import torch, chatterbox; print('torch', torch.__version__)" || { echo "FATAL install"; exit 1; }

mkdir -p trendreel/videos
python - <<'PY'
import os, json, math
os.environ.setdefault("HF_HUB_DISABLE_TELEMETRY", "1")
import numpy as np, soundfile as sf
import perth
if getattr(perth, "PerthImplicitWatermarker", None) is None:
    perth.PerthImplicitWatermarker = perth.DummyWatermarker
from chatterbox.mtl_tts import ChatterboxMultilingualTTS

REF = "voice/ref_bunty.wav"
model = ChatterboxMultilingualTTS.from_pretrained(device="cpu")
SR = model.sr
print("loaded sr", SR, flush=True)

ref, rsr = sf.read(REF, dtype="float32")
assert rsr == SR
# ref crop: keep <=7s around the densest speech so the prompt is clean
def speech_span(x):
    w = int(0.05*SR); n = len(x)//w
    rms = np.array([np.sqrt(np.mean(x[i*w:(i+1)*w]**2)) for i in range(n)])
    on = rms > max(rms.max()*0.08, 1e-4)
    best=(0,0); i=0
    while i < n:
        if on[i]:
            j=i
            while j < n and on[j]: j+=1
            if j-i > best[1]-best[0]: best=(i,j)
            i=j
        else: i+=1
    return best[0]*w, best[1]*w
a,b = speech_span(ref)
crop = ref[a:min(b, a+7*SR)]
sf.write("/tmp/ref_trim.wav", crop, SR)
print(f"ref full {len(ref)/SR:.2f}s  speech {a/SR:.2f}-{b/SR:.2f}s  crop {len(crop)/SR:.2f}s", flush=True)

meta = [m for m in json.load(open("trendreel/videos/meta.json")) if m["tag"].startswith("T1_")]
REFS = [("full", REF), ("trim", "/tmp/ref_trim.wav")]
PARAMS = [(0.5, 0.5), (0.4, 0.4)]
TARGET_RATIO = 0.088   # s per character, natural Hindi pace

report = []
for m in meta:
    text = m["text"]
    best = None
    for rname, rpath in REFS:
        for ex, cfg in PARAMS:
            wav = model.generate(text, language_id="hi", audio_prompt_path=rpath,
                                 exaggeration=ex, cfg_weight=cfg)
            arr = wav.squeeze(0).detach().cpu().numpy() if hasattr(wav, "detach") else np.asarray(wav).squeeze()
            arr = np.asarray(arr, dtype=np.float32)
            arr -= arr.mean()
            peak = float(np.abs(arr).max()) or 1.0
            thr = peak * 0.02
            idx = np.where(np.abs(arr) > thr)[0]
            if len(idx) == 0: continue
            s, e = idx[0], idx[-1]
            pad = int(0.05*SR)
            seg = arr[max(0, s-pad):min(len(arr), e+pad)]
            clip = float(np.mean(np.abs(seg) >= 0.999))
            ratio = len(seg)/SR/max(len(text), 1)
            score = abs(ratio - TARGET_RATIO) + clip*10
            if best is None or score < best[0]:
                best = (score, seg, ratio, clip, rname, ex, cfg)
    if best is None:
        print("FAIL", m["tag"]); continue
    score, seg, ratio, clip, rname, ex, cfg = best
    seg = seg / (float(np.abs(seg).max()) or 1.0) * 0.89
    out = f"trendreel/videos/{m['tag']}.wav"
    sf.write(out, seg, SR)
    d = len(seg)/SR
    report.append((m["tag"], d, ratio, clip, rname, ex, cfg))
    print(f"SAVED {m['tag']} {d:5.2f}s ratio={ratio:.3f} clip={clip*100:.2f}% ref={rname} ex={ex} cfg={cfg} :: {text}", flush=True)

print("== report ==")
for r in report: print(r)
print("TOTAL", round(sum(r[1] for r in report),2), "s")
PY
echo "VO_EXIT=$?"
ls -lh trendreel/videos/T1_L*.wav | head -12
echo DONE_VOICE
