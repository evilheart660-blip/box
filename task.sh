python3 -m venv /tmp/wv 2>/dev/null || true
/tmp/wv/bin/pip install -q faster-whisper 2>&1|tail -1
/tmp/wv/bin/python - <<'PY'
from faster_whisper import WhisperModel
m=WhisperModel("small",device="cpu",compute_type="int8")
segs,info=m.transcribe("vo_ref/ref.wav",language="hi",beam_size=5,vad_filter=True)
print("LANG",info.language,round(info.duration,2))
for s in segs: print(f"[{s.start:.2f}-{s.end:.2f}] {s.text.strip()}")
PY
# task-id: 1797322428787178045
