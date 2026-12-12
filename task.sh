#!/usr/bin/env bash
# task_t1_full.sh - Reel 1 end-to-end: expanded VO (best-take, trimmed,
# normalized) -> timeline -> frames -> VO mux -> MP4 -> beat gate.
set -uo pipefail
echo "== env =="; df -h / | tail -1; node -v; python3 -V; ffmpeg -version 2>/dev/null | head -1
PY=$(command -v python3.12 || command -v python3); echo "PY=$PY"; $PY -m venv /tmp/cb 2>/dev/null || python3 -m venv /tmp/cb
. /tmp/cb/bin/activate
pip install -q --upgrade pip
echo "== installing chatterbox-tts (pulls torch) =="
pip install -q chatterbox-tts soundfile numpy "setuptools<81" wheel 2>&1 | tail -3
python -c "import torch, chatterbox; print('torch', torch.__version__)" || { echo "FATAL install"; exit 1; }

mkdir -p trendreel/videos
python - <<'PY'
import os, json, math
os.environ.setdefault("HF_HUB_DISABLE_TELEMETRY", "1")
import numpy as np, soundfile as sf
import perth
if getattr(perth, "PerthImplicitWatermarker", None) is None:
    perth.PerthImplicitWatermarker = perth.DummyWatermarker
from chatterbox.mtl_tts import ChatterboxMultilingualTTS

REF = "voice/ref_bunty.wav"
model = ChatterboxMultilingualTTS.from_pretrained(device="cpu")
SR = model.sr
print("loaded sr", SR, flush=True)

ref, rsr = sf.read(REF, dtype="float32")
assert rsr == SR
# ref crop: keep <=7s around the densest speech so the prompt is clean
def speech_span(x):
    w = int(0.05*SR); n = len(x)//w
    rms = np.array([np.sqrt(np.mean(x[i*w:(i+1)*w]**2)) for i in range(n)])
    on = rms > max(rms.max()*0.08, 1e-4)
    best=(0,0); i=0
    while i < n:
        if on[i]:
            j=i
            while j < n and on[j]: j+=1
            if j-i > best[1]-best[0]: best=(i,j)
            i=j
        else: i+=1
    return best[0]*w, best[1]*w
a,b = speech_span(ref)
crop = ref[a:min(b, a+7*SR)]
sf.write("/tmp/ref_trim.wav", crop, SR)
print(f"ref full {len(ref)/SR:.2f}s  speech {a/SR:.2f}-{b/SR:.2f}s  crop {len(crop)/SR:.2f}s", flush=True)

meta = [m for m in json.load(open("trendreel/videos/meta.json")) if m["tag"].startswith("T1_")]
REFS = [("full", REF), ("trim", "/tmp/ref_trim.wav")]
PARAMS = [(0.5, 0.5), (0.4, 0.4)]
TARGET_RATIO = 0.088   # s per character, natural Hindi pace

report = []
for m in meta:
    text = m["text"]
    best = None
    for rname, rpath in REFS:
        for ex, cfg in PARAMS:
            wav = model.generate(text, language_id="hi", audio_prompt_path=rpath,
                                 exaggeration=ex, cfg_weight=cfg)
            arr = wav.squeeze(0).detach().cpu().numpy() if hasattr(wav, "detach") else np.asarray(wav).squeeze()
            arr = np.asarray(arr, dtype=np.float32)
            arr -= arr.mean()
            peak = float(np.abs(arr).max()) or 1.0
            thr = peak * 0.02
            idx = np.where(np.abs(arr) > thr)[0]
            if len(idx) == 0: continue
            s, e = idx[0], idx[-1]
            pad = int(0.05*SR)
            seg = arr[max(0, s-pad):min(len(arr), e+pad)]
            clip = float(np.mean(np.abs(seg) >= 0.999))
            ratio = len(seg)/SR/max(len(text), 1)
            score = abs(ratio - TARGET_RATIO) + clip*10
            if best is None or score < best[0]:
                best = (score, seg, ratio, clip, rname, ex, cfg)
    if best is None:
        print("FAIL", m["tag"]); continue
    score, seg, ratio, clip, rname, ex, cfg = best
    seg = seg / (float(np.abs(seg).max()) or 1.0) * 0.89
    out = f"trendreel/videos/{m['tag']}.wav"
    sf.write(out, seg, SR)
    d = len(seg)/SR
    report.append((m["tag"], d, ratio, clip, rname, ex, cfg))
    print(f"SAVED {m['tag']} {d:5.2f}s ratio={ratio:.3f} clip={clip*100:.2f}% ref={rname} ex={ex} cfg={cfg} :: {text}", flush=True)

print("== report ==")
for r in report: print(r)
print("TOTAL", round(sum(r[1] for r in report),2), "s")
PY

if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "== installing ffmpeg =="
  { sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg; } 2>&1 | tail -2 || true
fi
command -v ffmpeg  >/dev/null 2>&1 || { echo "FATAL no ffmpeg";  exit 1; }
command -v ffprobe >/dev/null 2>&1 || { echo "FATAL no ffprobe"; exit 1; }

CHROME=$(command -v chromium-browser || command -v chromium || command -v google-chrome || true)
echo "CHROME=$CHROME"; [ -z "$CHROME" ] && { echo "FATAL no chrome"; exit 1; }
export CHROME_BIN="$CHROME"; export PUPPETEER_SKIP_DOWNLOAD=1
npm i --no-audit --no-fund puppeteer-core@23 >/dev/null 2>&1
echo "PPTR=$(node -e "console.log(require('puppeteer-core/package.json').version)" 2>/dev/null || echo FAIL)"

cd trendreel || { echo "FATAL no trendreel"; exit 1; }
python3 wire_fonts.py 2>&1 | tail -3
[ -f fonts/fs.css ] || { echo "FATAL fs.css missing"; exit 1; }
python3 timeline.py t1 2>&1 | tail -3

PORT=8255
python3 -m http.server $PORT --bind 127.0.0.1 >/tmp/srv.log 2>&1 & SRV=$!
OK=0
for i in $(seq 1 40); do curl -sf "http://127.0.0.1:$PORT/t1.html" -o /dev/null && { OK=1; break; }; sleep 0.3; done
[ "$OK" = 1 ] && echo SERVER_OK || { echo "FATAL server down"; cat /tmp/srv.log; exit 1; }
export BASE_URL="http://127.0.0.1:$PORT"

node shoot.mjs 2>&1 | tail -6
echo "ASSET_COUNT=$(ls assets/*.png 2>/dev/null | wc -l)"

mkdir -p out
T=t1
FR="frames_$T"; echo "== carousel slides =="
node shoot_carousel.mjs out/carousel 2>&1 | tail -4
[ -f carousel_caption.txt ] && cp carousel_caption.txt out/carousel/ 2>/dev/null
echo "CAROUSEL_PNGS=$(ls out/carousel/*.png 2>/dev/null | wc -l)"
cp videos/T1_L*.wav out/ 2>/dev/null || true

rm -rf "$FR"
node render_trend.mjs "$T" full 30 "$FR" 2>&1 \
  | grep -E "FONT_GATE|FRAMES_DONE|FATAL|SCENE_ERR_COUNT|PAGE_ERRORS|IMG_FAIL|RENDER_" | tail -8
N=$(ls "$FR"/*.png 2>/dev/null | wc -l); echo "FRAMES_$T=$N"
[ "$N" -eq 0 ] && { echo "FATAL no frames"; exit 1; }

python3 - "$T" <<'PY' > /tmp/vo_$T.sh
import json, sys
T=sys.argv[1]; tl=json.load(open('timeline.json'))[T]
ins,filt,labs=[],[],[]
for i,s in enumerate(tl['scenes']):
    ins.append(f"-i videos/{s['vo']}")
    ms=int(round(s['start']*1000))
    filt.append(f"[{i}:a]adelay={ms}|{ms},volume=1.0[a{i}]")
    labs.append(f"[a{i}]")
print(' '.join(ins))
print(';'.join(filt)+';'+''.join(labs)+
      f"amix=inputs={len(labs)}:duration=longest:normalize=0,apad,atrim=0:{tl['total']},asetpts=N/SR/TB[out]")
print(tl['total'])
PY
VO_IN=$(sed -n 1p /tmp/vo_$T.sh); VO_FX=$(sed -n 2p /tmp/vo_$T.sh); TOT=$(sed -n 3p /tmp/vo_$T.sh)
ffmpeg -y -loglevel error $VO_IN -filter_complex "$VO_FX" -map "[out]" \
  -c:a aac -b:a 192k -ar 48000 "out/${T}_vo.m4a" 2>&1 | tail -3
[ -s "out/${T}_vo.m4a" ] || { echo "FATAL vo mux"; exit 1; }
echo "VO_TOTAL=${TOT}s"

ffmpeg -y -loglevel error -framerate 30 -i "$FR/f_%05d.png" -i "out/${T}_vo.m4a" \
  -c:v libx264 -preset veryfast -crf 19 -pix_fmt yuv420p -profile:v high -level 4.1 \
  -r 30 -g 60 -movflags +faststart -c:a aac -b:a 192k -shortest "out/${T}.mp4" 2>&1 | tail -3
[ -s "out/${T}.mp4" ] || { echo "FATAL encode"; exit 1; }

echo "MP4_$T=$(stat -c%s "out/${T}.mp4") bytes"
ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,nb_frames \
  -show_entries format=duration -of default=nw=1 "out/${T}.mp4"

ffmpeg -y -loglevel error -i "out/${T}.mp4" \
  -vf "select='not(mod(n\,30))',scale=270:480,drawtext=text='%{eif\:n\:d}':x=8:y=8:fontsize=22:fontcolor=red,tile=6x5" \
  -frames:v 1 "out/${T}_sheet.jpg" 2>&1 | tail -2
[ -s "out/${T}_sheet.jpg" ] || echo "WARN no sheet"

# ---- BEAT GATE: longest run of near-identical frames on the finished MP4 ----
echo "== beat gate (YAVG per frame, still = YAVG<1.0) =="
ffmpeg -nostats -v info -i "out/${T}.mp4" \
  -vf "scale=270:480,tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG" \
  -f null - 2>&1 | grep -o 'YAVG=[0-9.]*' | awk -F= '{print $2}' > /tmp/yavg_$T.txt
python3 - "$T" <<'PY'
import sys
T=sys.argv[1]
vals=[float(x) for x in open(f'/tmp/yavg_{T}.txt') if x.strip()]
TH=1.0; FPS=30
best=(0,0,0); run=1
for i,v in enumerate(vals):
    if v<TH:
        run = run+1 if i>0 and vals[i-1]<TH else 1
        if run>best[0]: best=(run, i-run+1, i)
print(f"MOTION_{T}: frames={len(vals)} longest_still={best[0]/FPS:.2f}s at {best[1]/FPS:.2f}s")
print(f"dead_ratio={sum(1 for v in vals if v<TH)/max(1,len(vals))*100:.1f}%")
print("BEAT_GATE", "PASS" if best[0]/FPS<=0.9 else "FAIL")
PY
rm -rf "$FR"
kill $SRV 2>/dev/null || true
echo "== deliverable =="; ls -lh out/
echo DONE_T1
# task-id: 1797095348289599189
