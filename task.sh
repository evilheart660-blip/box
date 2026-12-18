#!/usr/bin/env bash
# task_voice5.sh - IndicF5 with Bunty's voice sample at 1.1x, ONE test line first.
# Clean fix for the empty-audio bug: instead of patching register_parameter /
# MelSpectrogram, make transformers' init_empty_weights a no-op so the model
# (and its vocoder) is built directly on cpu with real weights.
set -uo pipefail
ROOT="$PWD"; OUT="$ROOT/out/voice5"; mkdir -p "$OUT"
LOG="$OUT/voice5.log"; : > "$LOG"
log(){ echo "$@" | tee -a "$LOG"; }

if [ -f "$HOME/miniconda3/etc/profile.d/conda.sh" ]; then . "$HOME/miniconda3/etc/profile.d/conda.sh"
elif [ -f /usr/share/miniconda/etc/profile.d/conda.sh ]; then . /usr/share/miniconda/etc/profile.d/conda.sh; fi
conda create -n indicf5 python=3.10 -y >>"$LOG" 2>&1 || true
conda activate indicf5
PY=$(command -v python)
log "PY=$PY"

"$PY" -m pip install -q "git+https://github.com/ai4bharat/IndicF5.git" 2>&1 | tail -2
"$PY" -m pip install -q --force-reinstall --no-deps "torch==2.6.0" "torchaudio==2.6.0" --index-url https://download.pytorch.org/whl/cpu 2>&1 | tail -1
"$PY" -m pip install -q "numpy<=1.26.4" 2>&1 | tail -1
"$PY" -c "import torch, torchaudio; print('TORCH', torch.__version__, 'TA', torchaudio.__version__)"

# Bunty's reference at 1.1x (pitch preserved): the sample user approved.
mkdir -p vo_bunty
if [ ! -f vo_bunty/ref.wav ]; then
  ffmpeg -y -loglevel error -i voice/VOICE-FINAL-1.10x.m4a -ar 24000 -ac 1 vo_bunty/ref.wav
fi
ffprobe -v error -show_entries format=duration -of csv=p=0 vo_bunty/ref.wav

export HF_TOKEN="${HF_TOKEN:-}"
export TORCHDYNAMO_DISABLE=1 TORCH_COMPILE_DISABLE=1

"$PY" - <<'PY' 2>&1 | tee -a "$LOG"
import os, traceback
try:
    from huggingface_hub import login
    tok = os.environ.get("HF_TOKEN", "").strip()
    print("TOKEN_SET", bool(tok))
    if tok: login(token=tok, add_to_git_credential=False)

    import torch
    torch.compile = lambda m=None, *a, **k: m if m is not None else (lambda f: f)

    # THE clean fix: stop transformers from building the model on the meta
    # device at all. No meta context => no register_parameter patches, no
    # MelSpectrogram device fights, and the vocoder gets its real weights.
    import transformers.modeling_utils as mu
    import contextlib
    mu.init_empty_weights = lambda *a, **k: contextlib.nullcontext()

    from transformers import AutoModel
    model = AutoModel.from_pretrained("ai4bharat/IndicF5", trust_remote_code=True,
                                      low_cpu_mem_usage=False)
    print("MODEL_LOADED")

    # health check: vocoder weights must be real, not empty/meta
    bad = 0
    for n, p in model.named_parameters():
        if p.numel() and not torch.isfinite(p).all():
            bad += 1
    print("NONFINITE_PARAMS", bad)

    import numpy as np, soundfile as sf
    text = "एजेंट को ब्राउज़र चलाना हो, तो पहला खयाल क्या आता है? कुकीज़ एक्सपोर्ट करना?"
    audio = model(text, ref_audio_path="vo_bunty/ref.wav",
                  ref_text=open("ref_text.txt", encoding="utf-8").read().strip())
    audio = np.array(audio, dtype=np.float32)
    if audio.max() > 1.0: audio = audio / 32768.0
    sf.write("out/voice5/L01.wav", audio, 24000)
    uniq = len(set(np.round(audio, 6)))
    print("GENERATED", round(len(audio)/24000, 2), "s uniq", uniq,
          "min", round(float(audio.min()), 3), "max", round(float(audio.max()), 3))
except Exception:
    print("F5_FAIL")
    traceback.print_exc()
PY

log "== verify =="
if [ -f "$OUT/L01.wav" ]; then
  ffmpeg -i "$OUT/L01.wav" -af volumedetect -f null - 2>&1 | grep -E "mean_volume|max_volume" | tee -a "$LOG"
fi
echo VOICE5_TASK_DONE
# task-id: 1797565464464579073
