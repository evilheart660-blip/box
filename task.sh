#!/usr/bin/env bash
# task_voice9.sh - all 12 reel-2 lines with IndicF5 + Bunty's sample at 1.1x,
# using the verified direct-constructor path (no from_pretrained meta context).
set -uo pipefail
ROOT="$PWD"; OUT="$ROOT/out/voice9"; mkdir -p "$OUT"
LOG="$OUT/voice9.log"; : > "$LOG"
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
    from transformers.dynamic_module_utils import get_class_from_dynamic_module
    INF5Model = get_class_from_dynamic_module("model.INF5Model", "ai4bharat/IndicF5")
    model = INF5Model(cfg).to(torch.device("cpu"))
    print("MODEL_BUILT")

    import numpy as np, soundfile as sf
    REF_AUDIO = "vo_bunty/ref.wav"
    REF_TEXT = open("ref_text.txt", encoding="utf-8").read().strip()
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
    for tag, text in LINES:
        audio = model(text, ref_audio_path=REF_AUDIO, ref_text=REF_TEXT)
        audio = np.array(audio, dtype=np.float32)
        if np.abs(audio).max() > 1.0: audio = audio / 32768.0
        sf.write(f"out/voice9/{tag}.wav", audio, 24000)
        print(tag, "dur", round(len(audio)/24000, 2),
              "uniq", len(set(np.round(audio, 6))),
              "rms", round(float(np.sqrt((audio**2).mean())), 4))
    print("VOICE9_DONE")
except Exception:
    print("VOICE9_FAIL")
    traceback.print_exc()
PY

log "== verify =="
for f in "$OUT"/L*.wav; do
  [ -f "$f" ] || continue
  D=$(ffmpeg -i "$f" -af volumedetect -f null - 2>&1 | grep -o "mean_volume: .*" | head -1)
  log "$(basename "$f") $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f")s $D"
done
echo VOICE9_TASK_DONE
# task-id: 1797581943987369870
