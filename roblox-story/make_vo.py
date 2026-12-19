"""Kokoro (kokoro-onnx) English voice-over for a roblox-style-video episode.

Reads episode.json, generates one wav per dialogue line into vo/, attaches it to
dialogue[].audio (the renderer's recorded-voice path), stretches each shot so the
line fits, and rewrites durationSeconds to the new sum.
"""
import json, os, sys
import soundfile as sf
from kokoro_onnx import Kokoro

spec_path = sys.argv[1] if len(sys.argv) > 1 else "episode.json"
voice = sys.argv[2] if len(sys.argv) > 2 else "am_fenrir"
speed = float(sys.argv[3]) if len(sys.argv) > 3 else 1.05

base = os.path.dirname(os.path.abspath(spec_path))
spec = json.load(open(spec_path))
os.makedirs(os.path.join(base, "vo"), exist_ok=True)

model = os.environ.get("KOKORO_MODEL", "kokoro-v1.0.onnx")
voices = os.environ.get("KOKORO_VOICES", "voices-v1.0.bin")
kokoro = Kokoro(model, voices)

n = 0
for shot in spec.get("shots", []):
    longest = 0.0
    for d in shot.get("dialogue") or []:
        text = d.get("en") or d.get("zh") or d.get("text") or ""
        if not text.strip():
            continue
        samples, sr = kokoro.create(text, voice=voice, speed=speed, lang="en-us")
        fn = f"vo/line_{n:02d}.wav"
        sf.write(os.path.join(base, fn), samples, sr)
        dur = len(samples) / float(sr)
        d["audio"] = fn
        longest = max(longest, dur + 0.45)
        n += 1
        print(f"{fn} {dur:5.2f}s  {text[:60]}")
    if longest:
        shot["durationSec"] = round(max(float(shot.get("durationSec", 0)), longest), 2)
    shot.pop("_audioDur", None)
    shot.pop("_maxAudio", None)

total = sum(float(s.get("durationSec", 0)) for s in spec.get("shots", []))
spec["durationSeconds"] = round(total, 2)
json.dump(spec, open(spec_path, "w"), indent=1)
print(f"lines={n} total={total:.2f}s")
