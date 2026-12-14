# mux_vo.py - place each VO line at its scene start, then loudnorm the master.
import json, os, subprocess, sys

video, vdir, tlpath, outpath = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
tl = json.load(open(tlpath))

inputs, filters, labels = [], [], []
for i, s in enumerate(tl["scenes"]):
    tag = s.get("vo")
    if not tag:
        continue
    f = os.path.join(vdir, tag + ".mp3")
    if not os.path.exists(f):
        print("missing VO", f)
        continue
    inputs += ["-i", f]
    ms = int(round(s["start"] * 1000))
    filters.append(f"[{len(inputs)//2}:a]adelay={ms}|{ms}[a{i}]")
    labels.append(f"[a{i}]")

if not labels:
    print("no VO to mux"); sys.exit(1)

nf = len(inputs)//2
mix = "".join(labels) + f"amix=inputs={nf}:duration=longest:normalize=0[mixed]"
filters.append(mix)
filters.append("[mixed]loudnorm=I=-16:TP=-1.5:LRA=11[out]")

cmd = ["ffmpeg", "-y", "-loglevel", "error", "-i", video] + inputs + [
    "-filter_complex", ";".join(filters),
    "-map", "0:v", "-map", "[out]",
    "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", outpath]
print(" ".join(cmd[:8]), "...")
r = subprocess.run(cmd, capture_output=True, text=True)
print("rc", r.returncode, r.stderr[-800:] if r.returncode else "ok")
