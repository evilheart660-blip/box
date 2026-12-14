#!/usr/bin/env bash
# task_r3.sh — render R1.html (v2: true loop + real proof panels + measured numbers)
# Pass 1: full render, measure real frames/secs/render-time.
# Pass 2: re-render ONLY the numbers scene with those real values injected, splice in.
set -uo pipefail
ROOT="$PWD"
P="$ROOT/r1pack"
OUT="$ROOT/out/assets"
mkdir -p "$OUT"
LOG="$OUT/render.log"
: > "$LOG"
log(){ echo "$@" | tee -a "$LOG"; }

log "== env =="
node -v | tee -a "$LOG"
CHROME=$(command -v chromium-browser || command -v chromium || command -v google-chrome || true)
log "CHROME=$CHROME"
[ -z "$CHROME" ] && { log "FATAL no chrome"; exit 1; }
export CHROME_BIN="$CHROME" PUPPETEER_SKIP_DOWNLOAD=1

if ! command -v ffmpeg >/dev/null 2>&1; then
  { sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg; } >/dev/null 2>&1 || true
fi
FF=$(command -v ffmpeg); FP=$(command -v ffprobe)
log "FF=$FF"

log "== deps =="
npm i --no-audit --no-fund puppeteer-core@23 >>"$LOG" 2>&1
log "npm_rc=$?"

WORK="$ROOT/r1work"
rm -rf "$WORK"; mkdir -p "$WORK"
cp -r "$P"/* "$WORK"/
cd "$WORK" || exit 1

log "== VO durations (exact) =="
: > vo_dur.txt
for f in videos/*.mp3; do
  b=$(basename "$f" .mp3)
  d=$("$FP" -v error -show_entries format=duration -of csv=p=0 "$f")
  echo "$b $d" >> vo_dur.txt
  log "VO $b $d"
done

log "== pass 1: full render =="
node render_r1.mjs frames 30 frames_r1 2>&1 | tee -a "$LOG"
RC=${PIPESTATUS[0]}
log "RENDER_RC=$RC"
NF=$(ls frames_r1/*.png 2>/dev/null | wc -l)
log "FRAMES=$NF"
[ "$NF" -lt 100 ] && { log "FATAL too few frames"; tail -40 "$LOG"; exit 1; }

# real measured numbers from the pass we just did
RSEC=$(grep -oP '^RENDER_SECONDS \K[0-9.]+' "$LOG" | tail -1)
VDUR=$(python3 -c "print(round($NF/30, 2))")
log "MEASURED frames=$NF secs=$VDUR render=$RSEC"
python3 - "$NF" "$VDUR" "$RSEC" <<'PY'
import json, sys
frames, secs, render = int(sys.argv[1]), float(sys.argv[2]), float(sys.argv[3])
json.dump({"frames":frames, "secs":secs, "render":round(render)}, open("stats.json","w"))
print("stats.json", open("stats.json").read())
PY

log "== pass 2: numbers scene with real values =="
# s4 runs 12.43s → 16.81s at 30fps
S4F0=$(( 1243 * 30 / 100 ))
S4F1=$(( 1681 * 30 / 100 + 1 ))
log "S4_RANGE $S4F0..$S4F1"
node render_r1.mjs frames 30 frames_r1 "$S4F0" "$S4F1" 2>&1 | tee -a "$LOG"
log "PASS2_RC=$?"
NF2=$(ls frames_r1/*.png 2>/dev/null | wc -l)
log "FRAMES_AFTER_SPLICE=$NF2"

log "== encode video =="
"$FF" -y -loglevel error -framerate 30 -i frames_r1/f_%05d.png \
  -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -movflags +faststart \
  "$OUT/r1_video_only.mp4" 2>&1 | tee -a "$LOG"
"$FP" -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,nb_frames \
  -show_entries format=duration -of default=nw=1 "$OUT/r1_video_only.mp4" | tee -a "$LOG"

log "== proof frames =="
D=$("$FP" -v error -show_entries format=duration -of csv=p=0 "$OUT/r1_video_only.mp4")
log "VIDEO_DUR=$D"
i=0
for frac in 0 1 2 3 4 5 6 7 8 9 10 11 12; do
  T=$(python3 -c "print(round($D*$frac/13,2))")
  "$FF" -y -loglevel error -ss "$T" -i "$OUT/r1_video_only.mp4" -frames:v 1 "$OUT/f$i.png"
  i=$((i+1))
done
"$FF" -y -loglevel error -i "$OUT/r1_video_only.mp4" \
  -vf "select='not(mod(n\,15))',scale=300:-1,tile=4x3" -frames:v 1 "$OUT/contact.jpg"
log "CONTACT=$(stat -c%s "$OUT/contact.jpg" 2>/dev/null||echo 0)"

log "== mux VO =="
python3 mux_vo.py "$OUT/r1_video_only.mp4" videos vo_plan.json "$OUT/r1_final.mp4" 2>&1 | tee -a "$LOG"
if [ -f "$OUT/r1_final.mp4" ]; then
  "$FP" -v error -show_entries format=duration -show_entries stream=codec_type,width,height \
    -of default=nw=1 "$OUT/r1_final.mp4" | tee -a "$LOG"
  SIL=$("$FF" -i "$OUT/r1_final.mp4" -af silencedetect=noise=-33dB:d=0.20 -f null - 2>&1 \
        | grep -oP 'silence_duration: \K[0-9.]+' | awk '{s+=$1} END{print s+0}')
  TOTD=$("$FP" -v error -show_entries format=duration -of csv=p=0 "$OUT/r1_final.mp4")
  python3 -c "t=$TOTD; s=$SIL; print('SPEECH_RATIO', round((t-s)/t,3), 'silence', round(s,2), 'total', round(t,2))" | tee -a "$LOG"
  cp "$OUT/r1_final.mp4" "$OUT/r1_deliver.mp4"
  # duration parity: the mux must not shorten the video
  python3 - "$OUT/r1_video_only.mp4" "$OUT/r1_final.mp4" <<'PY' 2>&1 | tee -a "$LOG"
import subprocess, sys
def d(p):
    return float(subprocess.run(["ffprobe","-v","error","-show_entries","format=duration",
                                 "-of","csv=p=0",p], capture_output=True, text=True).stdout.strip())
v, f = d(sys.argv[1]), d(sys.argv[2])
print("DUR_PARITY video", round(v,3), "final", round(f,3), "delta", round(f-v,3),
      "PASS" if abs(f-v) < 0.15 else "FAIL")
PY
  # per-scene audio gate: every scene window must actually carry voice.
  # volumedetect logs mean_volume at INFO level, so -v error would hide it.
  # -t (duration) after the input is unambiguous; -to is not.
  python3 - "$OUT/r1_final.mp4" <<'PY' 2>&1 | tee -a "$LOG"
import subprocess, sys, re
vid = sys.argv[1]
DUR = [3.45, 4.45, 4.53, 4.38, 2.07, 2.07, 2.19, 3.50]
starts, t = [], 0.0
for d in DUR:
    starts.append(t); t += d
bad = 0
for i, s in enumerate(starts):
    d = DUR[i]
    r = subprocess.run(["ffmpeg","-hide_banner","-nostats","-v","info",
                        "-ss",f"{s:.2f}","-t",f"{d:.2f}","-i",vid,
                        "-af","volumedetect","-f","null","-"],
                       capture_output=True, text=True)
    txt = r.stderr
    m = re.search(r"mean_volume:\s*(-?[0-9.]+) dB", txt)
    mv = float(m.group(1)) if m else -99.0
    ok = mv > -34.0
    if not ok: bad += 1
    print(f"AUDIO s{i+1} {s:.2f}-{s+d:.2f} mean={mv:.1f}dB {'ok' if ok else 'SILENT'}")
print("AUDIO_GATE", "PASS" if bad == 0 else f"FAIL {bad} silent scene(s)")
PY
fi

# loop gate: first frame vs last frame (mechanical; vision check is separate)
"$FF" -y -loglevel error -i "$OUT/r1_video_only.mp4" -frames:v 1 "$OUT/loop_a.png" 2>>"$LOG" || log "LOOP_A_FAIL"
"$FF" -y -loglevel error -sseof -0.10 -i "$OUT/r1_video_only.mp4" -frames:v 1 "$OUT/loop_b.png" 2>>"$LOG" || log "LOOP_B_FAIL"
python3 - "$OUT/loop_a.png" "$OUT/loop_b.png" <<'PY' 2>&1 | tee -a "$LOG"
import sys, subprocess
def gray(p):
    r = subprocess.run(["ffmpeg","-v","error","-i",p,"-vf","scale=54:96,format=gray",
                        "-f","rawvideo","-"], capture_output=True)
    return r.stdout
a, b = gray(sys.argv[1]), gray(sys.argv[2])
if not a or not b:
    print("LOOP_GATE_SKIP no data", len(a), len(b))
else:
    n = min(len(a), len(b))
    diff = sum(abs(a[i]-b[i]) for i in range(n)) / n
    print("LOOP_MEAN_DIFF", round(diff,2), "PASS" if diff < 14 else "FAIL", "n=", n)
PY

ls -la "$OUT" | tee -a "$LOG"
cd "$ROOT/out" && zip -qr "$ROOT/r1.zip" assets
log "ZIP=$(stat -c%s "$ROOT/r1.zip" 2>/dev/null || echo 0)"
log "== DONE =="
# task-id: 1797286164129929005
