#!/usr/bin/env bash
# transcribe the VO master so we know its exact lines before slicing
set -uo pipefail
pip install -q faster-whisper 2>&1 | tail -2
python3 - <<'PY'
from faster_whisper import WhisperModel
m = WhisperModel("small", device="cpu", compute_type="int8")
segs, info = m.transcribe("voice/VOICE-FINAL-1.10x.m4a", language="hi", beam_size=5, vad_filter=True)
print("LANG", info.language, round(info.duration, 2))
for s in segs:
    print(f"[{s.start:.2f}-{s.end:.2f}] {s.text.strip()}")
PY
# task-id: 1797334761252586117
