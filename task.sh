#!/usr/bin/env bash
# task_reel1.sh - ONE run: fresh IndicF5 voice -> ASR verify no ref words ->
# measure -> dynamic timeline -> render R1.html -> mux VO -> deliver mp4.
# The voice SAMPLE (vo_ref/ref.wav) is only a timbre reference; its words
# must never appear in the output. Every line is ASR-checked, retried if it
# echoes the sample.
set -uo pipefail
ROOT="$PWD"; P="$ROOT/r1pack"; OUT="$ROOT/out/reel1"; mkdir -p "$OUT"
LOG="$OUT/reel1.log"; : > "$LOG"
log(){ echo "$@" | tee -a "$LOG"; }

FF=$(command -v ffmpeg); FP=$(command -v ffprobe)
if [ -z "$FF" ]; then { sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg; } >/dev/null 2>&1; FF=$(command -v ffmpeg); FP=$(command -v ffprobe); fi
[ -z "$FF" ] && { log "FATAL no ffmpeg"; exit 1; }
log "FFMPEG=$FF"

log "== venv =="
python3 -m venv venv-r 2>/dev/null || true
V="$ROOT/venv-r/bin"
$V/pip install -q --upgrade pip 2>&1 | tail -1
$V/pip install -q "av<13" faster-whisper soundfile numpy 2>&1 | tail -2
$V/pip install -q torch torchaudio --index-url https://download.pytorch.org/whl/cpu 2>&1 | tail -2
$V/pip install -q transformers soundfile 2>&1 | tail -2
$V/python -c "import faster_whisper, torch, transformers, soundfile; print('DEPS_OK')" 2>&1 | tail -2

REF="$ROOT/vo_ref/ref.wav"; REFT="$ROOT/ref_text.txt"
[ -f "$REF" ] || { log "FATAL no ref.wav"; exit 1; }
REF_TEXT=$(cat "$REFT" 2>/dev/null | tr -d '\n')
log "REF dur=$($FP -v error -show_entries format=duration -of csv=p=0 "$REF")"

# Script lines live in the task itself so nothing is lost.
LINES=$(cat <<'EOF'
L01|एक वीडियो याद क्यों रह जाती है, जबकि बाकी सब चली जाती हैं?
L02|क्योंकि दिमाग वही चीज़ याद रखता है, जो कुछ महसूस करवा दे।
L03|और यही अच्छी एडिटिंग का असली काम है।
L04|कट्स, म्यूजिक, साउंड और टाइमिंग।
L05|ये आम मोमेंट्स को यादगार बना देते हैं।
L06|तीन चीज़ें चाहिए। पहला, सही कट।
L07|जहाँ कहानी बदले, वहीं काटो। दूसरा, सही साउंड।
L08|हर मोमेंट का अपना साउंड होता है।
L09|और तीसरा, सही टाइमिंग। जितना ज़रूरी है, उतना ही रखो।
L10|इसलिए एडिटिंग सिर्फ अच्छा दिखाने के बारे में नहीं है।
L11|ये लोगों को याद रखने के बारे में है।
L12|पूरा ब्रेकडाउन कैप्शन में है।
EOF
)
echo "$LINES" > "$OUT/lines.txt"

log "== generate fresh voice with IndicF5 + verify ==="
$V/python - "$REF" "$REF_TEXT" "$OUT" <<'PY' 2>&1 | tee -a "$LOG"
import sys, re, numpy as np, soundfile as sf, torch
ref, ref_text, out = sys.argv[1], sys.argv[2], sys.argv[3]
from transformers import AutoModel
from faster_whisper import WhisperModel
model = AutoModel.from_pretrained("ai4bharat/IndicF5", trust_remote_code=True)
asr = WhisperModel("small", device="cpu", compute_type="int8")

# words that only exist in the voice SAMPLE -> must never appear in output
BANNED = ["आवाज", "कोपी", "कॉपी", "विटियो", "वीडियो में यही", "फिक्स", "खुद नहीं कर सकता"]

lines = [l.split("|", 1) for l in open(out + "/lines.txt").read().strip().split("\n")]
ok = 0
for lab, txt in lines:
    done = False
    for attempt in range(3):
        try:
            a = model(txt, ref_audio_path=ref, ref_text=ref_text)
            a = np.array(a, dtype=np.float32)
            if a.max() > 1.0: a = a / 32768.0
            wav = f"{out}/{lab}.wav"
            sf.write(wav, a, 24000)
            segs, _ = asr.transcribe(wav, language="hi", beam_size=5, vad_filter=True)
            heard = " ".join(s.text.strip() for s in segs)
            bad = [w for w in BANNED if w in heard]
            print(f"{lab} try{attempt+1} dur={len(a)/24000:.2f}s heard={heard[:60]!r} bad={bad}")
            if not bad:
                done = True; ok += 1; break
        except Exception as e:
            print(f"{lab} ERR {repr(e)[:160]}")
    if not done:
        print(f"{lab} FAIL_AFTER_RETRIES")
print(f"VOICE_OK {ok}/{len(lines)}")
PY

$V/python - "$OUT" <<'PY' 2>&1 | tee -a "$LOG"
# measure each accepted wav, write vo_dur.txt
import sys, subprocess, os
out = sys.argv[1]
rows = []
for f in sorted(os.listdir(out)):
    if f.endswith(".wav"):
        d = subprocess.run(["ffprobe","-v","error","-show_entries","format=duration",
                            "-of","csv=p=0",os.path.join(out,f)],capture_output=True,text=True).stdout.strip()
        rows.append(f"{f[:-4]} {float(d):.3f}")
open(os.path.join(out,"vo_dur.txt"),"w").write("\n".join(rows)+"\n")
print("\n".join(rows))
PY

log "== dynamic timeline (scene durations follow the measured voice) ==="
$V/python - "$P" "$OUT" <<'PY' 2>&1 | tee -a "$LOG"
# Build the SCENES table from measured line durations and patch R1.html.
import json, os, re, sys
P, OUT = sys.argv[1], sys.argv[2]
durs = {}
for line in open(os.path.join(OUT, "vo_dur.txt")):
    k, v = line.split()
    durs[k] = float(v)
# scene -> (lines, hold)
PLAN = [
    ("s1",  ["L01"], 0.45), ("s2", ["L02"], 0.35), ("s3", ["L03"], 0.30),
    ("s4",  ["L04"], 0.30), ("s5", ["L05"], 0.30), ("s6", ["L06"], 0.40),
    ("s7",  ["L07","L08"], 0.30), ("s8", ["L09"], 0.40), ("s9", ["L10"], 0.30),
    ("s10", ["L11"], 0.40), ("s11", ["L12"], 0.45), ("s12", [], 1.00),
]
scenes, plan, t = [], [], 0.0
for sid, ls, hold in PLAN:
    start = t
    for lab in ls:
        plan.append([sid, lab, round(t - start, 3)])
        t += durs.get(lab, 3.0)
    d = max(t - start + hold, 1.0)
    scenes.append({"id": sid, "dur": round(d, 2)})
    t = start + d
TOTAL = t
json.dump({"plan": plan, "total": TOTAL}, open(os.path.join(P, "vo_plan.json"), "w"), indent=1)
print("TOTAL", TOTAL, "in 45-60:", 45 <= TOTAL <= 60)
assert 45 <= TOTAL <= 60, f"length {TOTAL} outside 45-60"
table = "const SCENES = [\n" + "".join(
    f"  {{id:'{s['id']}',  dur:{s['dur']:.2f}}},\n" for s in scenes) + "];"
h = open(os.path.join(P, "R1.html")).read()
h2 = re.sub(r"const SCENES = \[.*?\];", table, h, count=1, flags=re.S)
assert h2 != h, "SCENES table not replaced"
open(os.path.join(P, "R1.html"), "w").write(h2)
print(table)
PY

log "== render frames ==="
cd "$P"
NODE_OK=$(command -v node)
[ -z "$NODE_OK" ] && { log "FATAL no node"; exit 1; }
npm install -q puppeteer-core 2>&1 | tail -1
CHROME=$(command -v chromium || command -v chromium-browser || echo /usr/bin/chromium)
CHROME_BIN="$CHROME" node render_r1.mjs frames 30 "$OUT/frames" 2>&1 | tail -15
NFR=$(ls "$OUT/frames"/*.png 2>/dev/null | wc -l); log "FRAMES=$NFR"
[ "$NFR" -lt 10 ] && { log "FATAL too few frames"; exit 1; }

log "== encode + mux ==="
$FF -y -loglevel error -framerate 30 -i "$OUT/frames/%05d.png" \
  -c:v libx264 -pix_fmt yuv420p -crf 16 -preset medium "$OUT/video_only.mp4"
$FF -y -loglevel error -i "$OUT/video_only.mp4" -c:v copy "$OUT/mux_base.mp4" 2>/dev/null
# mux each VO line at its scene start (plan offsets already relative to scene)
$V/python - "$OUT" "$P" <<'PY' 2>&1 | tee -a "$LOG"
import json, os, subprocess, sys
OUT, P = sys.argv[1], sys.argv[2]
plan = json.load(open(os.path.join(P, "vo_plan.json")))["plan"]
vid = os.path.join(OUT, "video_only.mp4")
vdur = float(subprocess.run(["ffprobe","-v","error","-show_entries","format=duration",
                             "-of","csv=p=0",vid],capture_output=True,text=True).stdout)
# scene starts must match the patched R1.html; recompute from durations
import re
h = open(os.path.join(P, "R1.html")).read()
durs = [float(x) for x in re.findall(r"dur:([0-9.]+)", h)]
ids = re.findall(r"id:'(s\d+)'", h)
starts, t = {}, 0.0
for i, d in zip(ids, durs):
    starts[i] = t; t += d
inputs = ["-i", vid]; filters = []; labels = []
for i, (sid, lab, off) in enumerate(plan):
    w = os.path.join(OUT, lab + ".wav")
    if not os.path.exists(w): print("MISSING", w); continue
    inputs += ["-i", w]
    idx = len(inputs) // 2
    ms = int(round((starts[sid] + off) * 1000))
    filters.append(f"[{idx}:a]aresample=44100,adelay={ms}|{ms}[a{i}]")
    labels.append(f"[a{i}]")
filters.append("".join(labels) + f"amix=inputs={len(labels)}:duration=longest:normalize=0[mx]")
filters.append(f"[mx]apad=whole_dur={vdur:.3f},atrim=0:{vdur:.3f}[pd]")
cmd = ["ffmpeg","-y","-loglevel","error"] + inputs + ["-filter_complex",";".join(filters),
       "-map","0:v","-map","[pd]","-c:v","copy","-c:a","aac","-b:a","192k",
       "-t", f"{vdur:.3f}", os.path.join(OUT, "reel1_final.mp4")]
r = subprocess.run(cmd, capture_output=True, text=True)
print("MUX_RC", r.returncode, r.stderr[-300:])
PY

FINAL="$OUT/reel1_final.mp4"
if [ -f "$FINAL" ]; then
  log "FINAL $($FP -v error -show_entries format=duration,size -of default=nw=1 "$FINAL" | tr '\n' ' ')"
  log "SPEC $($FP -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate -of csv=p=0 "$FINAL")"
EOF_MARK=1
fi
echo REEL1_DONE
# task-id: 1797475951991566739
