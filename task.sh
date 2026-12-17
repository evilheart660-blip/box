#!/usr/bin/env bash
# task_mux2.sh - mux the 12 VO lines of reel 2 onto the rendered video.
# Each line starts exactly at its scene start; DURS must match R2.html SCENES.
# Video: out/reel2/reel2_video_only.mp4  Voice: out/voice2/L01..L12.wav
set -uo pipefail
ROOT="$PWD"; V="$ROOT/vid2/reel2_video_only.mp4"; A="$ROOT/vo2"
OUT="$ROOT/out/reel2"; mkdir -p "$OUT"
LOG="$OUT/mux2.log"; : > "$LOG"
log(){ echo "$@" | tee -a "$LOG"; }

FF=$(command -v ffmpeg); FP=$(command -v ffprobe); [ -z "$FF" ] && { sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg; FF=$(command -v ffmpeg); FP=$(command -v ffprobe); }

[ -f "$V" ] || { log "FATAL no video $V"; exit 1; }
VID_DUR=$($FP -v error -show_entries format=duration -of csv=p=0 "$V")
log "VID_DUR=$VID_DUR"

python3 - "$V" "$A" "$OUT" <<'PY' 2>&1 | tee -a "$LOG"
import json, os, subprocess, sys

video, vdir, outdir = sys.argv[1], sys.argv[2], sys.argv[3]

# must match R2.html SCENES exactly (s1..s12)
DURS = [4.40, 4.80, 4.60, 4.80, 4.40, 4.80, 4.40, 4.20, 4.60, 4.20, 5.60, 1.20]
# line -> scene index (0-based). s12 is the loop coda, no VO.
LINEMAP = [("L%02d" % (i+1), i) for i in range(11)] + [("L12", 10)]

starts, t = [], 0.0
for d in DURS:
    starts.append(t); t += d

def probe(p):
    r = subprocess.run(["ffprobe","-v","error","-show_entries","format=duration",
                        "-of","csv=p=0",p], capture_output=True, text=True)
    return float(r.stdout.strip())

viddur = probe(video)
inputs, filters, labels = [], [], []
for k, (tag, si) in enumerate(LINEMAP):
    f = os.path.join(vdir, tag + ".wav")
    if not os.path.exists(f):
        print("MISSING", f); continue
    inputs += ["-i", f]
    idx = len(inputs)//2
    dur = probe(f)
    scene_dur = DURS[si]
    if tag == "L12":
        # coda line: place so it ends right at the video end
        ms = int(round(max(starts[si], viddur - dur - 0.05) * 1000))
        tempo = 1.0
    else:
        ms = int(round(starts[si] * 1000))
        # fit inside the scene (leave 0.12s breathing room) with gentle atempo
        avail = scene_dur - 0.12
        tempo = min(max(dur / avail, 1.0), 1.22)
    chain = f"adelay={ms}|{ms}"
    if tempo > 1.001:
        chain = f"atempo={tempo:.4f}," + chain
    filters.append(f"[{idx}:a]{chain},volume=1.0[a{idx}]")
    labels.append(f"[a{idx}]")
    print(f"{tag} -> s{si+1} @ {ms/1000:.2f}s dur={dur:.2f} tempo={tempo:.2f}")

n = len(labels)
if n == 0:
    print("NO_LINES"); sys.exit(1)
filters.append("".join(labels) + f"amix=inputs={n}:duration=longest:normalize=0[mx]")
filters.append(f"[mx]apad=whole_dur={viddur:.3f},atrim=0:{viddur:.3f}[pd]")
cmd = (["ffmpeg","-y","-loglevel","error","-i",video] + inputs +
       ["-filter_complex",";".join(filters),"-map","0:v","-map","[pd]",
        "-c:v","copy","-c:a","aac","-b:a","192k","-t",f"{viddur:.3f}",
        os.path.join(outdir,"reel2_final.mp4")])
print("RUN", " ".join(cmd)[:300])
subprocess.run(cmd, check=True)
print("MUX_DONE")
PY

$FP -v error -show_entries format=duration,size -of default=nw=1 "$OUT/reel2_final.mp4" | tee -a "$LOG"
$FP -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate -of csv=p=0 "$OUT/reel2_final.mp4" | tee -a "$LOG"
echo MUX2_TASK_DONE
# task-id: 1797531343154057113
