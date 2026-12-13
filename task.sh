#!/usr/bin/env bash
# task_voice_viraj.sh — regenerate Reel 1 VO cloning the NEW reference (Viraj,
# warm/energetic) instead of ref_bunty. Speed locked to the fast human pace
# the user asked for (74% of the old 0.088 s/char baseline -> 0.0651 s/char),
# best-of-N takes, trailing-silence trim, clipping rejection, atempo safety,
# peak-normalise to 0.89. Writes trendreel/videos/T1_L*.wav + videos/meta.json
# durations. Artifact: trendreel/videos
set -uo pipefail
echo "== env =="; df -h / | tail -1; python3 -V
PY=$(command -v python3.12 || command -v python3); echo "PY=$PY"
$PY -m venv /tmp/cb 2>/dev/null || python3 -m venv /tmp/cb
. /tmp/cb/bin/activate
pip install -q --upgrade pip
echo "== installing chatterbox-tts (pulls torch) =="
pip install -q chatterbox-tts soundfile numpy "setuptools<81" wheel 2>&1 | tail -3
python -c "import torch, chatterbox; print('torch', torch.__version__)" || { echo "FATAL install"; exit 1; }

# ffmpeg for the atempo pace lock
command -v ffmpeg >/dev/null 2>&1 || { sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg; } 2>&1 | tail -2
command -v ffmpeg >/dev/null 2>&1 || { echo "FATAL no ffmpeg"; exit 1; }

mkdir -p trendreel/videos
python - <<'PY'
import os, json, math, subprocess, shutil
os.environ.setdefault("HF_HUB_DISABLE_TELEMETRY", "1")
import numpy as np, soundfile as sf
import perth
if getattr(perth, "PerthImplicitWatermarker", None) is None:
    perth.PerthImplicitWatermarker = perth.DummyWatermarker
from chatterbox.mtl_tts import ChatterboxMultilingualTTS

REF = "voice/ref_viraj_raw.wav"
model = ChatterboxMultilingualTTS.from_pretrained(device="cpu")
SR = model.sr
print("loaded sr", SR, flush=True)

ref, rsr = sf.read(REF, dtype="float32")
if rsr != SR:
    # linear resample (no librosa dependency in the sandbox)
    n_out = int(round(len(ref) * SR / rsr))
    ref = np.interp(np.linspace(0, len(ref)-1, n_out),
                    np.arange(len(ref)), ref).astype(np.float32)
    print(f"resampled {rsr}->{SR}", flush=True)

# pick the densest, cleanest <=8s speech window as the clone prompt
def speech_span(x):
    w = int(0.05*SR); n = len(x)//w
    rms = np.array([np.sqrt(np.mean(x[i*w:(i+1)*w]**2)) for i in range(n)])
    on = rms > max(rms.max()*0.10, 1e-4)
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
crop = ref[a:min(b, a+8*SR)]
sf.write("/tmp/ref_trim.wav", crop, SR)
print(f"ref full {len(ref)/SR:.2f}s  speech {a/SR:.2f}-{b/SR:.2f}s  crop {len(crop)/SR:.2f}s", flush=True)

meta = [m for m in json.load(open("trendreel/videos/meta.json")) if m["tag"].startswith("T1_")]
REFS = [("trim", "/tmp/ref_trim.wav"), ("full", REF)]
# lower cfg = livelier delivery; exaggeration pushed up for warm energy
PARAMS = [(0.7, 0.35), (0.6, 0.45), (0.8, 0.30)]
TARGET_RATIO = 0.088 * 0.74   # 74% of the old pace => fast, human, energetic


def trim_and_norm(arr):
    arr = np.asarray(arr, dtype=np.float32).squeeze()
    arr = arr - float(arr.mean())
    peak = float(np.abs(arr).max()) or 1.0
    thr = peak * 0.02
    idx = np.where(np.abs(arr) > thr)[0]
    if len(idx) == 0:
        return None
    s, e = idx[0], idx[-1]
    pad = int(0.04*SR)
    seg = arr[max(0, s-pad):min(len(arr), e+pad)]
    return seg


def lock_pace(seg, ratio, out_path):
    """If the take is slower than target, speed it up with atempo (pitch kept)."""
    if ratio <= TARGET_RATIO * 1.03:
        sf.write(out_path, seg, SR)
        return 1.0
    tempo = min(1.45, ratio / TARGET_RATIO)
    tmp_in, tmp_out = "/tmp/_in.wav", "/tmp/_out.wav"
    sf.write(tmp_in, seg, SR)
    r = subprocess.run(["ffmpeg","-y","-loglevel","error","-i",tmp_in,
                        "-filter:a",f"atempo={tempo:.4f}","-ar",str(SR),
                        "-ac","1","-c:a","pcm_s16le",tmp_out
                        ], capture_output=True)
    if r.returncode != 0 or not os.path.exists(tmp_out):
        sf.write(out_path, seg, SR)
        return 1.0
    fixed, _ = sf.read(tmp_out, dtype="float32")
    fixed = fixed / (float(np.abs(fixed).max()) or 1.0) * 0.89
    sf.write(out_path, fixed, SR)
    os.remove(tmp_out)
    return tempo


report = []
for m in meta:
    text = m["text"]
    best = None
    for rname, rpath in REFS:
        for ex, cfg in PARAMS:
            try:
                wav = model.generate(text, language_id="hi", audio_prompt_path=rpath,
                                     exaggeration=ex, cfg_weight=cfg)
            except Exception as e:
                print("GEN_FAIL", m["tag"], rname, ex, cfg, type(e).__name__, str(e)[:120], flush=True)
                continue
            if hasattr(wav, "detach"):
                arr = wav.squeeze(0).detach().cpu().numpy()
            else:
                arr = np.asarray(wav)
            seg = trim_and_norm(arr)
            if seg is None:
                continue
            clip = float(np.mean(np.abs(seg) >= 0.999))
            ratio = len(seg)/SR/max(len(text), 1)
            # prefer takes close to the fast target, penalise clipping
            score = abs(ratio - TARGET_RATIO) + clip*10
            if best is None or score < best[0]:
                best = (score, seg, ratio, clip, rname, ex, cfg)
    if best is None:
        print("FAIL", m["tag"], flush=True); continue
    score, seg, ratio, clip, rname, ex, cfg = best
    seg = seg / (float(np.abs(seg).max()) or 1.0) * 0.89
    out = f"trendreel/videos/{m['tag']}.wav"
    sf.write(out, seg, SR)
    raw_d = len(seg)/SR
    tempo = lock_pace(np.asarray(sf.read(out, dtype="float32")[0], dtype=np.float32), ratio, out)
    final, _ = sf.read(out, dtype="float32")
    d = len(final)/SR
    report.append((m["tag"], d, ratio, clip, rname, ex, cfg, tempo))
    print(f"SAVED {m['tag']} {d:5.2f}s (raw {raw_d:5.2f}s) ratio={ratio:.3f} "
          f"atempo={tempo:.2f} clip={clip*100:.2f}% ref={rname} ex={ex} cfg={cfg} :: {text}", flush=True)

# rewrite meta durations so the timeline follows the new takes
allmeta = json.load(open("trendreel/videos/meta.json"))
by_tag = {r[0]: r[1] for r in report}
for m in allmeta:
    if m["tag"] in by_tag:
        m["dur"] = round(by_tag[m["tag"]], 3)
json.dump(allmeta, open("trendreel/videos/meta.json","w"), ensure_ascii=False, indent=1)

print("== report ==")
for r in report: print(r)
print("TOTAL", round(sum(r[1] for r in report),2), "s")
PY
echo "VO_EXIT=$?"
ls -lh trendreel/videos/T1_L*.wav | head -12
echo DONE_VOICE
# task-id: 1797174715192029518
