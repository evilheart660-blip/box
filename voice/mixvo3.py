import json, subprocess
T = json.load(open("timeline2.json"))
durs = [c["dur"] for c in T["cues"]]

# tighter gaps: 0.26 inside a scene, 0.48 only at the 3 visual cuts
GAP = {0:0.12, 1:0.30, 2:0.12, 3:0.12, 4:0.30, 5:0.12, 6:0.30, 7:0.12}
t = 0.14
cues = []
for i, d in enumerate(durs):
    s = t; e = s + d
    cues.append({"i":i+1,"text":T["cues"][i]["text"],"start":round(s,3),
                 "end":round(e,3),"dur":round(d,3)})
    t = e + GAP.get(i, 0.12)
total = round(t - 0.12 + 0.22, 3)

print(f"{'#':2} {'start':>7} {'end':>7} {'dur':>6}")
for c in cues: print(f"{c['i']:2} {c['start']:7.3f} {c['end']:7.3f} {c['dur']:6.3f}")
print(f"TOTAL {total}s")

# rebuild master
cmd_in, filt = [], []
for idx, c in enumerate(cues):
    cmd_in += ["-i", f"n{c['i']}.mp3"]
    ms = int(round(c["start"]*1000))
    filt.append(f"[{idx}:a]adelay={ms}|{ms}[a{idx}]")
mix = "".join(f"[a{i}]" for i in range(len(cues)))
filt.append(f"{mix}amix=inputs={len(cues)}:duration=longest:normalize=0[m]")
filt.append(f"[m]apad=whole_dur={total},atrim=0:{total},"
            "loudnorm=I=-16:TP=-1.5:LRA=9,aresample=24000[out]")
subprocess.run(["ffmpeg","-v","error","-y"]+cmd_in+["-filter_complex",";".join(filt),
    "-map","[out]","-ar","24000","-ac","1","-b:a","96k","vo2_master.wav"], check=True)

d = float(subprocess.run(["ffprobe","-v","error","-show_entries","format=duration",
    "-of","csv=p=0","vo2_master.wav"],capture_output=True,text=True).stdout.strip())
p = subprocess.run(["ffmpeg","-i","vo2_master.wav","-af",
    "silencedetect=noise=-33dB:d=0.15","-f","null","/dev/null"],
    capture_output=True, text=True)
sil = sum(float(l.split("silence_duration:")[1].strip().split()[0])
          for l in p.stderr.split("\n") if "silence_duration:" in l)
print(f"MASTER {d:.3f}s  SPEECH {d-sil:.3f}s = {(d-sil)/d*100:.1f}%")
json.dump({"cues":cues,"total":d}, open("timeline2.json","w"), ensure_ascii=False, indent=1)
