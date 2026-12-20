"""Kokoro VO for the v6 kit story. One wav per line + a single joined narrator.wav.

Then the kit's own trick (pitch x1.36, speed x1.25) is applied by the workflow, not here.
"""
import json, os, subprocess, sys

spec = json.load(open(sys.argv[1] if len(sys.argv) > 1 else "roblox-story/sleeps_vo.json"))
out = sys.argv[2] if len(sys.argv) > 2 else "v6kit/code/public/sleeps"
os.makedirs(out, exist_ok=True)
voice = spec.get("voice", "am_puck")

from kokoro_onnx import Kokoro
k = Kokoro("kokoro-v1.0.onnx", "voices-v1.0.bin")

paths = []
for i, line in enumerate(spec["lines"], 1):
    p = os.path.join(out, f"l{i:02d}.wav")
    s, sr = k.create(line, voice=voice, speed=1.0, lang="en-us")
    import soundfile as sf
    sf.write(p, s, sr)
    paths.append(p)
    print(f"{i:02d} {len(s)/sr:5.2f}s  {line[:52]}")

# concat with a small breath gap between sentences
lst = os.path.join(out, "list.txt")
with open(lst, "w") as f:
    for p in paths:
        f.write(f"file '{os.path.abspath(p)}'\n")
raw = os.path.join(out, "narrator_raw.wav")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lst,
                "-af", "apad=pad_dur=0.22", "-ar", "44100", "-ac", "1", raw], check=True)
d = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                          "-of", "csv=p=0", raw], capture_output=True, text=True).stdout)
print(f"raw narrator: {d:.2f}s -> {raw}")
