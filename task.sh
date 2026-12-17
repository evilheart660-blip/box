#!/usr/bin/env bash
# task_voice2.sh - generate the 12 Hindi VO lines for reel 2 (OpenCLI) with
# IndicF5, then ASR-verify each line: a line that echoes the reference
# sample's words is rejected (the sample is timbre only, never content).
set -uo pipefail
LOG=/tmp/voice2.log; : > "$LOG"
log() { echo "$@" | tee -a "$LOG"; }

if [ -f "$HOME/miniconda3/etc/profile.d/conda.sh" ]; then . "$HOME/miniconda3/etc/profile.d/conda.sh"
elif [ -f /usr/share/miniconda/etc/profile.d/conda.sh ]; then . /usr/share/miniconda/etc/profile.d/conda.sh; fi
conda create -n indicf5 python=3.10 -y >>"$LOG" 2>&1 || true
conda activate indicf5
PY=$(command -v python)
log "PY=$PY"; "$PY" --version | tee -a "$LOG"

log "== install IndicF5 =="
"$PY" -m pip install -q --upgrade pip 2>&1 | tail -1
"$PY" -m pip install -q "git+https://github.com/ai4bharat/IndicF5.git" 2>&1 | tail -3
"$PY" -m pip install -q --force-reinstall --no-deps "torch==2.6.0" "torchaudio==2.6.0" --index-url https://download.pytorch.org/whl/cpu 2>&1 | tail -2
"$PY" -m pip install -q "numpy<=1.26.4" faster-whisper 2>&1 | tail -1
"$PY" -c "import torch, torchaudio; print('TORCH', torch.__version__, 'TA', torchaudio.__version__)" 2>&1 | tail -1

export HF_TOKEN="${HF_TOKEN:-}"
export TORCHDYNAMO_DISABLE=1 TORCH_COMPILE_DISABLE=1
mkdir -p out/voice2

"$PY" - <<'PY' 2>&1 | tee -a "$LOG"
import os, traceback
import numpy as np

# Reel 2 lines (Devanagari Hindi). Acronyms spelled phonetically.
LINES = [
 ("L01", "एजेंट को ब्राउज़र चलाना हो, तो पहला खयाल क्या आता है? कुकीज़ एक्सपोर्ट करना?"),
 ("L02", "उसकी ज़रूरत ही नहीं। ओपन सी एल आई तुम्हारे लॉग इन किए हुए क्रोम से सीधे बात करता है।"),
 ("L03", "एक छोटा एक्सटेंशन, और एक लोकल डेमन। बस।"),
 ("L04", "सौ सत्तर से ज़्यादा साइट्स के एडेप्टर पहले से हैं। रेडिट, एक्स, झीहू, यूट्यूब।"),
 ("L05", "और अगर साइट की कोई कमांड नहीं? तो ब्राउज़र प्रिमिटिव्स से कोई भी पेज चलाओ।"),
 ("L06", "क्लिक, टाइप, फ़ॉर्म भरो, डेटा निकालो, स्क्रीनशॉट लो।"),
 ("L07", "हर कमांड जेसन देती है। ओके ट्रू, या ओके फ़ॉल्स। एजेंट के लिए ठीक-ठाक।"),
 ("L08", "फिर यही रोज़ का काम बन जाता है।"),
 ("L09", "जो काम तुम ब्राउज़र में करते हो, वो कमांड बन जाता है।"),
 ("L10", "क्योंकि एजेंट को पिक्सल नहीं, इंटरफ़ेस चाहिए।"),
 ("L11", "इसलिए अगली बार कुकीज़ मत ढूँढो। ब्राउज़र को ही टूल बनाओ।"),
 ("L12", "पूरा सेटअप कैप्शन में है।"),
]
# words from the reference sample - a generated line echoing these is rejected
REF_WORDS = ["आवाज", "कोपी", "कॉपी", "विटियो", "यही आवाज"]

try:
    from huggingface_hub import login
    tok = os.environ.get("HF_TOKEN", "").strip()
    if tok: login(token=tok, add_to_git_credential=False)
    import torch
    torch.compile = lambda m=None, *a, **k: m if m is not None else (lambda f: f)
    import torchaudio.transforms as tat
    _ms_init = tat.MelSpectrogram.__init__
    def _ms_cpu_init(self, *a, **k):
        with torch.device("cpu"):
            _ms_init(self, *a, **k)
    tat.MelSpectrogram.__init__ = _ms_cpu_init
    import f5_tts.infer.utils_infer as ui
    import torch.nn as _nn
    _ORIG_RP, _ORIG_RB = _nn.Module.register_parameter, _nn.Module.register_buffer
    def _wrap(fn):
        def inner(*a, **k):
            rp, rb = _nn.Module.register_parameter, _nn.Module.register_buffer
            _nn.Module.register_parameter, _nn.Module.register_buffer = _ORIG_RP, _ORIG_RB
            try:
                with torch.device("cpu"):
                    return fn(*a, **k)
            finally:
                _nn.Module.register_parameter, _nn.Module.register_buffer = rp, rb
        return inner
    ui.load_vocoder = _wrap(ui.load_vocoder)
    ui.load_model = _wrap(ui.load_model)
    from transformers import PreTrainedModel as _PTM
    if not hasattr(_PTM, "all_tied_weights_keys"):
        _PTM.all_tied_weights_keys = {}
    from transformers import AutoModel
    model = AutoModel.from_pretrained("ai4bharat/IndicF5", trust_remote_code=True,
                                      low_cpu_mem_usage=False)
    print("MODEL_LOADED")
    import soundfile as sf
    REF_AUDIO = "vo_ref/ref.wav"
    REF_TEXT = open("ref_text.txt", encoding="utf-8").read().strip()

    from faster_whisper import WhisperModel
    asr = WhisperModel("small", device="cpu", compute_type="int8")
    def transcribe(path):
        segs, _ = asr.transcribe(path, language="hi")
        return "".join(s.text for s in segs).strip()

    ok = 0
    for tag, text in LINES:
        done = False
        for attempt in range(2):
            audio = model(text, ref_audio_path=REF_AUDIO, ref_text=REF_TEXT)
            audio = np.array(audio, dtype=np.float32)
            if audio.max() > 1.0: audio = audio / 32768.0
            out = f"out/voice2/{tag}.wav"
            sf.write(out, audio, 24000)
            heard = transcribe(out)
            leak = [w for w in REF_WORDS if w in heard]
            print(tag, "try", attempt, "dur", round(len(audio)/24000, 2),
                  "LEAK" if leak else "OK", "|", heard[:90])
            if not leak:
                ok += 1; done = True; break
        if not done:
            print(tag, "REJECTED after retries")
    print("VOICE_DONE", ok, "of", len(LINES))
except Exception:
    traceback.print_exc()
    print("VOICE_FAIL")
PY
echo VOICE2_TASK_DONE
# task-id: 1797525441088105623
