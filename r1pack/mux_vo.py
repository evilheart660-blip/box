# mux_vo.py - place each VO line at its scene start using vo_plan.json
import json, os, subprocess, sys

video, vdir, planpath, outpath = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
plan = json.load(open(planpath))["plan"]
meta = json.load(open("vo_meta.json")) if os.path.exists("vo_meta.json") else {}

# scene starts must match R1.html SCENES
DUR = [3.45, 4.45, 4.53, 4.38, 2.07, 2.07, 2.19, 3.50]
starts, t = [], 0.0
for d in DUR:
    starts.append(t); t += d

inputs, filters, labels = [], [], []
for i, (sid, tag, off) in enumerate(plan):
    f = os.path.join(vdir, tag + ".mp3")
    if not os.path.exists(f):
        print("MISSING", f); continue
    inputs += ["-i", f]
    idx = len(inputs)//2          # input 0 is the video, so the first VO is input 1
    ms = int(round((starts[i] + off) * 1000))
    filters.append(f"[{idx}:a]adelay={ms}|{ms},volume=1.0[a{i}]")
    labels.append(f"[a{i}]")

n = len(labels)
filters.append("".join(labels) + f"amix=inputs={n}:duration=longest:normalize=0[mx]")
filters.append("[mx]loudnorm=I=-15:TP=-1.5:LRA=10[out]")

cmd = ["ffmpeg","-y","-loglevel","error","-i",video] + inputs + [
  "-filter_complex", ";".join(filters),
  "-map","0:v","-map","[out]",
  "-c:v","copy","-c:a","aac","-b:a","192k","-shortest", outpath]
r = subprocess.run(cmd, capture_output=True, text=True)
print("mux rc", r.returncode, (r.stderr[-600:] if r.returncode else "ok"))
print("voiced lines", n, "starts", [round(s,2) for s in starts])
