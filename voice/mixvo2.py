import json, subprocess, os
T = json.load(open("timeline2.json"))
cues, total = T["cues"], T["total"]

# Build the master VO by placing each tightened line at its exact cue start.
parts = []
for c in cues:
    parts.append(f"[{c['start']}:{c['end']}]")

# use adelay + amix, simpler: generate one silent bed then overlay each line
cmd_in = []
filt = []
for idx, c in enumerate(cues):
    cmd_in += ["-i", f"n{c['i']}.mp3"]
    ms = int(round(c["start"] * 1000))
    filt.append(f"[{idx}:a]adelay={ms}|{ms},volume=1.0[a{idx}]")

mix = "".join(f"[a{i}]" for i in range(len(cues)))
filt.append(f"{mix}amix=inputs={len(cues)}:duration=longest:normalize=0[mixed]")
filt.append(f"[mixed]apad=whole_dur={total},atrim=0:{total},"
            "loudnorm=I=-16:TP=-1.5:LRA=9,aresample=24000[out]")

cmd = ["ffmpeg", "-v", "error", "-y"] + cmd_in + [
    "-filter_complex", ";".join(filt),
    "-map", "[out]", "-ar", "24000", "-ac", "1", "-b:a", "96k",
    "vo2_master.wav"]
subprocess.run(cmd, check=True)

d = float(subprocess.run(["ffprobe","-v","error","-show_entries","format=duration",
    "-of","csv=p=0","vo2_master.wav"],capture_output=True,text=True).stdout.strip())
print(f"MASTER {d:.3f}s  (planned {total})")

# speech ratio measured, not assumed
p = subprocess.run(["ffmpeg","-i","vo2_master.wav","-af",
    "silencedetect=noise=-33dB:d=0.15","-f","null","/dev/null"],
    capture_output=True, text=True)
sil = sum(float(x) for x in
    [l.split("silence_duration:")[1].strip().split()[0]
     for l in p.stderr.split("\n") if "silence_duration:" in l])
voiced = d - sil
print(f"SPEECH {voiced:.3f}s = {voiced/d*100:.1f}%  silence {sil:.3f}s")
json.dump({"total":d,"voiced":round(voiced,3),"ratio":round(voiced/d,4)},
          open("vo2_audio_meta.json","w"), indent=1)
