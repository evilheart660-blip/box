#!/usr/bin/env bash
# task_voice8.sh - IndicF5 + Bunty 1.1x, ONE test line, DIRECT constructor.
# from_pretrained's meta-device context was the root cause of empty weights.
# Build INF5Model directly from its config (no transformers init machinery at
# all) and print vocoder weight stats to prove they are real.
set -uo pipefail
ROOT="$PWD"; OUT="$ROOT/out/voice8"; mkdir -p "$OUT"
LOG="$OUT/voice8.log"; : > "$LOG"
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

    from transformers import AutoConfig, PreTrainedModel as _PTM
    if not hasattr(_PTM, "all_tied_weights_keys"):
        _PTM.all_tied_weights_keys = {}

    cfg = AutoConfig.from_pretrained("ai4bharat/IndicF5", trust_remote_code=True)
    print("CONFIG_OK", type(cfg).__name__)

    # import the remote model class without from_pretrained
    from transformers.dynamic_module_utils import get_class_from_dynamic_module
    INF5Model = get_class_from_dynamic_module("model.INF5Model", "ai4bharat/IndicF5")
    print("CLASS_OK", INF5Model.__name__)

    model = INF5Model(cfg)   # direct constructor: no meta context, no init hooks
    print("MODEL_BUILT")

    for name in ("vocoder", "ema_model"):
        m = getattr(model, name, None)
        if m is None: print(name, "MISSING"); continue
        tot = nz = 0; mx = 0.0
        for p in m.parameters():
            tot += p.numel()
            nz += int((p != 0).sum())
            mx = max(mx, float(p.abs().max()))
        print(f"{name}: params={tot} nonzero={nz} maxabs={mx:.4f}")

    model = model.to(torch.device("cpu"))
    import numpy as np, soundfile as sf
    text = "एजेंट को ब्राउज़र चलाना हो, तो पहला खयाल क्या आता है? कुकीज़ एक्सपोर्ट करना?"
    audio = model(text, ref_audio_path="vo_bunty/ref.wav",
                  ref_text=open("ref_text.txt", encoding="utf-8").read().strip())
    audio = np.array(audio, dtype=np.float32)
    if np.abs(audio).max() > 1.0: audio = audio / 32768.0
    sf.write("out/voice8/L01.wav", audio, 24000)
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
echo VOICE8_TASK_DONE
# task-id: 1797581124679822975
