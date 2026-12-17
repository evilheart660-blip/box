#!/usr/bin/env bash
# task_f5check.sh - run the user's exact IndicF5 setup and report the truth:
#   conda create -n indicf5 python=3.10 -y
#   conda activate indicf5
#   pip install git+https://github.com/ai4bharat/IndicF5.git
# then load the model and generate ONE line from vo_ref/ref.wav.
set -uo pipefail
ROOT="$PWD"; OUT="$ROOT/out/f5check"; mkdir -p "$OUT"
LOG="$OUT/f5check.log"; : > "$LOG"
log(){ echo "$@" | tee -a "$LOG"; }

log "== python/conda env =="
if command -v conda >/dev/null; then
  log "conda found"
  # shellcheck disable=SC1090
  source "$(conda info --base)/etc/profile.d/conda.sh"
  conda create -n indicf5 python=3.10 -y 2>&1 | tail -3
  conda activate indicf5
  PY=$(command -v python)
else
  log "no conda - using uv python 3.10 venv"
  command -v uv || pip install -q uv 2>/dev/null || true
  uv python install 3.10 2>&1 | tail -2
  uv venv -p 3.10 "$ROOT/venv-f5" 2>&1 | tail -2
  PY="$ROOT/venv-f5/bin/python"
fi
log "PY=$PY"; "$PY" -V

log "== pip install git+https://github.com/ai4bharat/IndicF5.git =="
"$PY" -m pip install -q --upgrade pip 2>&1 | tail -1
"$PY" -m pip install -q "git+https://github.com/ai4bharat/IndicF5.git" 2>&1 | tail -5
# AFTER IndicF5, force a MATCHING torch/torchaudio pair: IndicF5's deps upgrade
# torch but leave torchaudio behind, and mismatched pairs break F5's
# MelSpectrogram with "Tensor on device cpu is not on the expected device meta!"
"$PY" -m pip install -q --force-reinstall --no-deps "torch==2.6.0" "torchaudio==2.6.0" --index-url https://download.pytorch.org/whl/cpu 2>&1 | tail -2
# IndicF5 requirements.txt pins numpy<=1.26.4
"$PY" -m pip install -q "numpy<=1.26.4" 2>&1 | tail -1
"$PY" -c "import torch, torchaudio; print('TORCH', torch.__version__, 'TA', torchaudio.__version__)" 2>&1 | tail -2
"$PY" -c "import importlib; m=importlib.import_module('f5_tts'); print('F5TTS_PKG_OK', m.__file__)" 2>&1 | tail -2

log "== load ai4bharat/IndicF5 (HF_TOKEN from secret) =="
# model.py wraps the vocoder in torch.compile(); dynamo's fake-tensor tracing
# breaks torchaudio MelSpectrogram ("Tensor on device cpu ... expected device meta").
# TORCHDYNAMO_DISABLE makes torch.compile a no-op while keeping the same code path.
export TORCHDYNAMO_DISABLE=1
export TORCH_COMPILE_DISABLE=1
"$PY" - <<'PY' 2>&1 | tee -a "$LOG"
import os, traceback
try:
    from huggingface_hub import login
    tok = os.environ.get("HF_TOKEN", "").strip()
    print("TOKEN_SET", bool(tok))
    if tok: login(token=tok, add_to_git_credential=False)
    # model.py calls torch.compile(vocoder); dynamo's fake-tensor tracing breaks
    # torchaudio MelSpectrogram ("cpu ... meta"). Env vars do not stop it here,
    # so neutralize torch.compile itself before the model module imports torch.
    import torch
    torch.compile = lambda m=None, *a, **k: m if m is not None else (lambda f: f)
    print("COMPILE_NEUTRALIZED", torch.__version__)
    # transformers inits the model under a meta-device context; vocos's
    # MelSpectrogram then mixes meta and cpu tensors ("Tensor on device cpu is
    # not on the expected device meta"). Force cpu for its construction.
    import torchaudio.transforms as tat
    _ms_init = tat.MelSpectrogram.__init__
    def _ms_cpu_init(self, *a, **k):
        with torch.device("cpu"):
            _ms_init(self, *a, **k)
    tat.MelSpectrogram.__init__ = _ms_cpu_init
    # transformers inits the remote model under a meta-device context; the
    # vocoder built inside it then fails on .to(device) ("Cannot copy out of
    # meta tensor"). Meta is a thread-local device context, so nesting a cpu
    # context around load_vocoder overrides it. model.py imports load_vocoder
    # from this module at load time, so patching here reaches it.
    import f5_tts.infer.utils_infer as ui
    _lv = ui.load_vocoder
    # accelerate's init_empty_weights doesn't only push a meta device context:
    # it patches nn.Module.register_parameter/register_buffer to force new
    # tensors onto meta. A nested cpu context can't undo that, so swap the
    # patched hooks back to the originals (captured here, before the context
    # is entered) while the vocoder is built.
    import torch.nn as _nn
    _ORIG_RP, _ORIG_RB = _nn.Module.register_parameter, _nn.Module.register_buffer
    def _lv_cpu(*a, **k):
        rp, rb = _nn.Module.register_parameter, _nn.Module.register_buffer
        _nn.Module.register_parameter, _nn.Module.register_buffer = _ORIG_RP, _ORIG_RB
        try:
            with torch.device("cpu"):
                return _lv(*a, **k)
        finally:
            _nn.Module.register_parameter, _nn.Module.register_buffer = rp, rb
    ui.load_vocoder = _lv_cpu
    _lm = ui.load_model
    def _lm_cpu(*a, **k):
        rp, rb = _nn.Module.register_parameter, _nn.Module.register_buffer
        _nn.Module.register_parameter, _nn.Module.register_buffer = _ORIG_RP, _ORIG_RB
        try:
            with torch.device("cpu"):
                return _lm(*a, **k)
        finally:
            _nn.Module.register_parameter, _nn.Module.register_buffer = rp, rb
    ui.load_model = _lm_cpu
    # transformers >=4.5x expects PreTrainedModel.all_tied_weights_keys; IndicF5's
    # remote code only defines the older _tied_weights_keys. Shim the attribute.
    from transformers import PreTrainedModel as _PTM
    if not hasattr(_PTM, "all_tied_weights_keys"):
        _PTM.all_tied_weights_keys = set()
    from transformers import AutoModel
    model = AutoModel.from_pretrained("ai4bharat/IndicF5", trust_remote_code=True,
                                      low_cpu_mem_usage=False)
    print("MODEL_LOADED")
    import numpy as np, soundfile as sf
    audio = model("और यही अच्छी एडिटिंग का असली काम है।",
                  ref_audio_path="vo_ref/ref.wav",
                  ref_text=open("ref_text.txt").read().strip())
    audio = np.array(audio, dtype=np.float32)
    if audio.max() > 1.0: audio = audio/32768.0
    sf.write("out/f5check/line_test.wav", audio, 24000)
    print("GENERATED", round(len(audio)/24000, 2), "s")
except Exception:
    print("F5_FAIL")
    traceback.print_exc()
PY

ls -la "$OUT" | tee -a "$LOG"
echo F5CHECK_DONE
# task-id: 1797504458512809811
