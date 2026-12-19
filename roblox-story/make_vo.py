"""Kokoro (kokoro-onnx) English voice-over for a roblox-style-video episode.

Fast kid narrator by default: a young Kokoro voice, then a pitch-up + tempo boost
(ffmpeg asetrate/atempo) so it reads like a quick kid telling the story.

Reads episode.json, generates one wav per dialogue line into vo/, attaches it to
dialogue[].audio (the renderer's recorded-voice path), stretches each shot so the
line fits, and rewrites durationSeconds to the new sum.

env:
  KOKORO_MODEL / KOKORO_VOICES   onnx model + voices bin
  NARRATOR_VOICE                Kokoro voice id (default am_puck)
  NARRATOR_PITCH                pitch factor (default 1.14 -> kid register)
  NARRATOR_TEMPO                extra tempo after pitch compensation (default 1.18)
"""
import json, os, subprocess, sys, tempfile
import soundfile as sf
from kokoro_onnx import Kokoro

spec_path = sys.argv[1] if len(sys.argv) > 1 else "episode.json"
voice = sys.argv[2] if len(sys.argv) > 2 else os.environ.get("NARRATOR_VOICE", "am_puck")
speed = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
pitch = float(os.environ.get("NARRATOR_PITCH", "1.14"))
tempo = float(os.environ.get("NARRATOR_TEMPO", "1.18"))

base = os.path.dirname(os.path.abspath(spec_path))
spec = json.load(open(spec_path))
os.makedirs(os.path.join(base, "vo"), exist_ok=True)

model = os.environ.get("KOKORO_MODEL", "kokoro-v1.0.onnx")
voices = os.environ.get("KOKORO_VOICES", "voices-v1.0.bin")
kokoro = Kokoro(model, voices)


def kidify(path_in, sr):
    """Pitch up + speed up in place; returns the final duration."""
    if pitch == 1.0 and tempo == 1.0:
        info = sf.info(path_in)
        return info.frames / float(info.samplerate)
    fd, tmp = tempfile.mkstemp(suffix=".wav")
    os.close(fd)
    af = f"asetrate={int(sr)}*{pitch},aresample={int(sr)},atempo={1 / pitch:.4f}"
    if tempo != 1.0:
        t = tempo
        stages = []
        while t > 2.0:
            stages.append("atempo=2.0")
            t /= 2.0
        stages.append(f"atempo={t:.4f}")
        af += "," + ",".join(stages)
    cmd = ["ffmpeg", "-v", "error", "-y", "-i", path_in, "-af", af, tmp]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print("WARN ffmpeg:", r.stderr[-300:])
        return sf.info(path_in).frames / float(sr)
    os.replace(tmp, path_in)
    info = sf.info(path_in)
    return info.frames / float(info.samplerate)


n = 0
for shot in spec.get("shots", []):
    longest = 0.0
    for d in shot.get("dialogue") or []:
        text = d.get("en") or d.get("zh") or d.get("text") or ""
        if not text.strip():
            continue
        samples, sr = kokoro.create(text, voice=voice, speed=speed, lang="en-us")
        rel = f"vo/line_{n:02d}.wav"
        out = os.path.join(base, rel)
        sf.write(out, samples, sr)
        dur = kidify(out, sr)
        d["audio"] = rel
        longest = max(longest, dur + 0.4)
        n += 1
        print(f"{rel} {dur:5.2f}s  {text[:70]}")
    if longest:
        shot["durationSec"] = round(max(float(shot.get("durationSec", 0)), longest), 2)

total = sum(float(s.get("durationSec", 0)) for s in spec.get("shots", []))
spec["durationSeconds"] = round(total, 2)
json.dump(spec, open(spec_path, "w"), indent=1)
print(f"lines={n} voice={voice} pitch={pitch} tempo={tempo} total={total:.2f}s")
