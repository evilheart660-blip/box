"""Kokoro (kokoro-onnx) English voice-over for a roblox-style-video episode.

Fast kid narrator: young Kokoro voice, pitched up, natural 1.1x speed.
Speech-paced timeline: every dialogue shot is trimmed to the real audio length
(+ a short tail) so there is no padding and no dead air. Nothing is stretched.

Reads episode.json, writes vo/line_XX.wav, attaches dialogue[].audio + .start + .dur
(captions follow the audio), rewrites shot durations and spec.durationSeconds.

env:
  KOKORO_MODEL / KOKORO_VOICES   model + voices bin
  NARRATOR_VOICE                 Kokoro voice id (default am_puck)
  NARRATOR_PITCH                 pitch factor (default 1.16, kid register)
  NARRATOR_TEMPO                 speaking speed after pitch comp (default 1.10)
"""
import json, os, subprocess, sys, tempfile
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

spec_path = sys.argv[1] if len(sys.argv) > 1 else "episode.json"
voice = os.environ.get("NARRATOR_VOICE", "am_puck")
pitch = float(os.environ.get("NARRATOR_PITCH", "1.16"))
tempo = float(os.environ.get("NARRATOR_TEMPO", "1.10"))
LEAD = 0.15       # dialogue starts this long after the cut
GAP = 0.18        # between two lines in the same shot
TAIL = 0.30       # shot stays this long after the last line ends

base = os.path.dirname(os.path.abspath(spec_path))
spec = json.load(open(spec_path))
os.makedirs(os.path.join(base, "vo"), exist_ok=True)

kokoro = Kokoro(os.environ.get("KOKORO_MODEL", "kokoro-v1.0.onnx"), os.environ.get("KOKORO_VOICES", "voices-v1.0.bin"))


def trim_silence(samples, sr, thresh=0.006, pad=0.04):
    mono = samples.mean(axis=1) if samples.ndim > 1 else samples
    idx = np.where(np.abs(mono) > thresh)[0]
    if len(idx) == 0:
        return samples
    a = max(0, int(idx[0]) - int(pad * sr))
    b = min(len(mono), int(idx[-1]) + int(pad * sr))
    return samples[a:b]


def kidify(path, sr):
    """Pitch up (kid) and speak at natural tempo; returns final duration."""
    fd, tmp = tempfile.mkstemp(suffix=".wav")
    os.close(fd)
    af = f"asetrate={int(sr)}*{pitch},aresample={int(sr)},atempo={1 / pitch:.4f},atempo={tempo:.4f}"
    r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", path, "-af", af, tmp], capture_output=True, text=True)
    if r.returncode != 0:
        print("WARN ffmpeg:", r.stderr[-300:])
        return sf.info(path).frames / float(sr)
    os.replace(tmp, path)
    return sf.info(path).frames / float(sr)


n = 0
speech = 0.0
max_gap = 0.0
for shot in spec.get("shots", []):
    ds = [d for d in (shot.get("dialogue") or []) if (d.get("en") or d.get("zh") or d.get("text") or "").strip()]
    if not ds:
        continue
    cursor = LEAD
    for i, d in enumerate(ds):
        text = d.get("en") or d.get("zh") or d.get("text")
        samples, sr = kokoro.create(text, voice=voice, speed=1.0, lang="en-us")
        samples = trim_silence(samples, sr)
        rel = f"vo/line_{n:02d}.wav"
        out = os.path.join(base, rel)
        sf.write(out, samples, sr)
        dur = kidify(out, sr)
        d["audio"] = rel
        d["start"] = round(cursor, 2)
        d["dur"] = round(dur, 2)
        speech += dur
        if i > 0:
            max_gap = max(max_gap, GAP)
        cursor += dur + GAP
        n += 1
        print(f"{rel} {dur:5.2f}s @{d['start']:.2f}  {text[:64]}")
    shot["durationSec"] = round(cursor - GAP + TAIL, 2)

total = round(sum(float(s.get("durationSec", 0)) for s in spec.get("shots", [])), 2)
spec["durationSeconds"] = total
json.dump(spec, open(spec_path, "w"), indent=1)
print(f"lines={n} voice={voice} pitch={pitch} tempo={tempo} speech={speech:.1f}s total={total:.1f}s")
if speech / total < 0.45:
    print(f"WARN speech only {100 * speech / total:.0f}% of runtime - add content, do not stretch")
