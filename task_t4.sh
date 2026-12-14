#!/usr/bin/env bash
# task_t4.sh - T4 "Premium Motion Stack" full build:
#   keys pass -> REAL self frames for result_strip -> full render -> VO mux ->
#   encode -> contact sheet -> beat gate on the finished MP4.
set -uo pipefail
echo "== env =="; df -h / | tail -1; node -v; python3 -V

# ---- ffmpeg: apt's update dies on the 403ing packages.microsoft.com repo ----
ensure_ffmpeg() {
  command -v ffmpeg >/dev/null 2>&1 && command -v ffprobe >/dev/null 2>&1 && return 0
  # drop the broken third-party repos so apt-get update can succeed
  ls /etc/apt/sources.list.d/ 2>/dev/null
  sudo rm -f /etc/apt/sources.list.d/microsoft* /etc/apt/sources.list.d/azure* \
             /etc/apt/sources.list.d/packages.microsoft* 2>/dev/null
  sudo apt-get update -qq 2>&1 | tail -3
  sudo apt-get install -y -qq ffmpeg 2>&1 | tail -3
  command -v ffmpeg >/dev/null 2>&1 && command -v ffprobe >/dev/null 2>&1 && return 0
  # last resort: static build with both binaries
  echo "apt failed, trying static build"
  curl -sfL --max-time 180 -o /tmp/ff.tar.xz \
    https://github.com/BtbN/FFmpeg-Builds/releases/download/latest/ffmpeg-master-latest-linux64-gpl.tar.xz || return 1
  mkdir -p /tmp/ff && tar -xJf /tmp/ff.tar.xz -C /tmp/ff --strip-components=1 || return 1
  export PATH="/tmp/ff/bin:$PATH"
  command -v ffmpeg >/dev/null 2>&1
}
ensure_ffmpeg || { echo "FATAL no ffmpeg"; exit 1; }
ffmpeg -version | head -1

CHROME=$(command -v chromium-browser || command -v chromium || command -v google-chrome || true)
echo "CHROME=$CHROME"; [ -z "$CHROME" ] && { echo "FATAL no chrome"; exit 1; }
export CHROME_BIN="$CHROME"; export PUPPETEER_SKIP_DOWNLOAD=1
npm i --no-audit --no-fund puppeteer-core@23 >/dev/null 2>&1
echo "PPTR=$(node -e "console.log(require('puppeteer-core/package.json').version)" 2>/dev/null || echo FAIL)"

cd trendreel || { echo "FATAL no trendreel"; exit 1; }
python3 wire_fonts.py 2>&1 | tail -3
[ -f fonts/fs.css ] || { echo "FATAL fs.css missing"; exit 1; }
python3 timeline.py t4 2>&1 | tail -4 || { echo "FATAL timeline"; exit 1; }

PORT=8256
python3 -m http.server $PORT --bind 127.0.0.1 >/tmp/srv.log 2>&1 & SRV=$!
OK=0
for i in $(seq 1 40); do curl -sf "http://127.0.0.1:$PORT/t4.html" -o /dev/null && { OK=1; break; }; sleep 0.3; done
[ "$OK" = 1 ] && echo SERVER_OK || { echo "FATAL server down"; cat /tmp/srv.log; exit 1; }
export BASE_URL="http://127.0.0.1:$PORT"

T=t4

# ---- pass 1: key frames -> REAL self frames for result_strip --------------
rm -rf assets keys_$T
node render_trend.mjs $T keys 30 keys_$T 2>&1 \
  | grep -E "FONT_GATE|KEYS_DONE|FATAL|SCENE_ERR_COUNT|PAGE_ERRORS|IMG_FAIL|KEY " | tail -8
mkdir -p assets
python3 - <<'PY'
import glob, shutil, os
ks = sorted(glob.glob('keys_t4/*.jpg'))
print('KEYS_FOUND', len(ks))
# spread 6 picks across the whole film, skipping the first (hook) and last (cta)
pick = []
if len(ks) >= 8:
    idxs = [2, 5, 9, 13, 17, 21]
    pick = [ks[min(i, len(ks)-1)] for i in idxs]
else:
    pick = ks[:6]
for n, p in enumerate(pick, 1):
    dst = 'assets/self_%02d.png' % n
    os.system('ffmpeg -y -loglevel error -i %s -vf scale=340:604:force_original_aspect_ratio=increase,crop=340:604 %s' % (p, dst))
    print('SELF', dst, os.path.getsize(dst), 'from', os.path.basename(p))
PY
SELF=$(ls assets/self_*.png 2>/dev/null | wc -l); echo "SELF_FRAMES=$SELF"
[ "$SELF" -lt 3 ] && { echo "FATAL no self frames"; exit 1; }

# ---- pass 2: full render --------------------------------------------------
FR="frames_$T"; rm -rf "$FR"
node render_trend.mjs "$T" full 30 "$FR" 2>&1 \
  | grep -E "FONT_GATE|FRAMES_DONE|FATAL|SCENE_ERR_COUNT|PAGE_ERRORS|IMG_FAIL|RENDER_" | tail -8
N=$(ls "$FR"/*.png 2>/dev/null | wc -l); echo "FRAMES_$T=$N"
[ "$N" -eq 0 ] && { echo "FATAL no frames"; exit 1; }

mkdir -p out
# ---- VO mux from the measured timeline -------------------------------------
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

# ---- encode ---------------------------------------------------------------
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

# ---- BEAT GATE: longest run of near-identical frames on the finished MP4 ---
echo "== beat gate (YDIF per frame @540, still = YDIF<1.0) =="
ffmpeg -nostats -v info -i "out/${T}.mp4" \
  -vf "scale=540:960,signalstats,metadata=print:key=lavfi.signalstats.YDIF" \
  -f null - 2>&1 | grep -o 'YDIF=[0-9.]*' | awk -F= '{print $2}' > /tmp/ydif_$T.txt
python3 - "$T" <<'PY'
import sys
T=sys.argv[1]
vals=[float(x) for x in open(f'/tmp/ydif_{T}.txt') if x.strip()]
TH=1.0; FPS=30
best=(0,0,0); run=1
for i,v in enumerate(vals):
    if v<TH:
        run = run+1 if i>0 and vals[i-1]<TH else 1
        if run>best[0]: best=(run, i-run+1, i)
print(f"MOTION_{T}: frames={len(vals)} longest_still={best[0]/FPS:.2f}s at {best[1]/FPS:.2f}s")
print(f"dead_ratio={sum(1 for v in vals if v<TH)/max(1,len(vals))*100:.1f}%")
print("BEAT_GATE", "PASS" if best[0]/FPS<=0.9 else "FAIL")
# per-second still profile, so a failing scene can be located exactly
pro=[]
for s in range(int(len(vals)/FPS)):
    w=vals[s*FPS:(s+1)*FPS]
    pro.append("%02d:%d" % (s, sum(1 for v in w if v<TH)))
print("STILL_PROFILE", " ".join(pro))
PY
rm -rf "$FR" keys_$T
kill $SRV 2>/dev/null || true
echo "== deliverable =="; ls -lh out/
echo DONE_T4
