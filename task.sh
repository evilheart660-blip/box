#!/usr/bin/env bash
# task_voice7.sh - IndicF5 with Bunty's voice at 1.1x, ONE test line.
# Root-cause fix v2: torch's meta device is a DeviceContext TorchFunctionMode
# that injects device='meta' into tensor constructors. Neutralize the context
# itself: entering 'meta' does nothing, so the vocoder builds on cpu with real
# weights (the NaN/-32768 audio came from empty meta weights).
set -uo pipefail
ROOT="$PWD"; OUT="$ROOT/out/voice7"; mkdir -p "$OUT"
LOG="$OUT/voice7.log"; : > "$LOG"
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
"$PY" -c "import torch, torchaudio, transformers; print('TORCH', torch.__version__, 'TA', torchaudio.__version__, 'TR', transformers.__version__)"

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

    # --- root fix: the meta device context becomes a no-op ---
    import torch.utils._device as _dev
    class _NoopDeviceContext(torch.overrides.TorchFunctionMode):
        def __init__(self, device):
            self.device = torch.device(device)
        def __enter__(self):
            return self
        def __exit__(self, *a):
            return False
        def __torch_function__(self, func, types, args=(), kwargs=None):
            return func(*args, **(kwargs or {}))
    _dev.DeviceContext = _NoopDeviceContext
    # torch.device('meta') as a context manager resolves DeviceContext at call
    # time from this module, so the swap is enough.
    print("DEVICE_CONTEXT_NEUTRALIZED")

    from transformers import PreTrainedModel as _PTM
    if not hasattr(_PTM, "all_tied_weights_keys"):
        _PTM.all_tied_weights_keys = {}

    from transformers import AutoModel
    model = AutoModel.from_pretrained("ai4bharat/IndicF5", trust_remote_code=True,
                                      low_cpu_mem_usage=False)
    print("MODEL_LOADED")

    tot = bad = 0
    for n, p in model.named_parameters():
        tot += p.numel()
        if p.numel() and not torch.isfinite(p).all():
            bad += 1
    print("PARAMS", tot, "NONFINITE_TENSORS", bad)

    import numpy as np, soundfile as sf
    text = "एजेंट को ब्राउज़र चलाना हो, तो पहला खयाल क्या आता है? कुकीज़ एक्सपोर्ट करना?"
    audio = model(text, ref_audio_path="vo_bunty/ref.wav",
                  ref_text=open("ref_text.txt", encoding="utf-8").read().strip())
    audio = np.array(audio, dtype=np.float32)
    if np.abs(audio).max() > 1.0: audio = audio / 32768.0
    sf.write("out/voice7/L01.wav", audio, 24000)
    print("GENERATED", round(len(audio)/24000, 2), "s uniq", len(set(np.round(audio, 6))),
          "min", round(float(audio.min()), 3), "max", round(float(audio.max()), 3),
          "rms", round(float(np.sqrt((audio**2).mean())), 4))
except Exception:
    print("F5_FAIL")
    traceback.print_exc()
PY

log "== verify =="
if [ -f "$OUT/L01.wav" ]; then
  ffmpeg -i "$OUT/L01.wav" -af volumedetect -f null - 2>&1 | grep -E "mean_volume|max_volume" | tee -a "$LOG"
fi
echo VOICE7_TASK_DONE
# task-id: 1797580516960333170
