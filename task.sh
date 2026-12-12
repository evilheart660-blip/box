#!/usr/bin/env bash
# task_qa.sh — motion QA gate BEFORE a full 14-min render.
# Renders each trend at full res, measures hold-energy, prints per-scene verdicts.
set -uo pipefail
if ! command -v ffmpeg >/dev/null 2>&1; then
  { sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg; } 2>&1 | tail -2 || true
fi
command -v ffmpeg >/dev/null 2>&1 || { echo "FATAL no ffmpeg"; exit 1; }
CHROME=$(command -v chromium-browser || command -v chromium || command -v google-chrome)
export CHROME_BIN="$CHROME"; export PUPPETEER_SKIP_DOWNLOAD=1
npm i --no-audit --no-fund puppeteer-core@23 >/dev/null 2>&1
cd trendreel
python3 timeline.py t1 t2 t3 2>&1 | tail -4
PORT=8252
python3 -m http.server $PORT --bind 127.0.0.1 >/dev/null 2>&1 & SRV=$!
for i in $(seq 1 40); do curl -sf "http://127.0.0.1:$PORT/t1.html" -o /dev/null && break; sleep 0.3; done
export BASE_URL="http://127.0.0.1:$PORT"
node shoot.mjs >/dev/null 2>&1 || true
mkdir -p qa
WHICH="${*:-t1 t2 t3}"
echo "TRENDS=$WHICH"
for T in $WHICH; do
  echo "======== $T ========"
  node render_trend.mjs "$T" full 30 "qa/f_$T" 2>&1 | grep -E "FONT_GATE|FRAMES_DONE|SCENE_ERR_COUNT|FATAL" | tail -4
  ffmpeg -y -loglevel error -framerate 30 -i "qa/f_$T/f_%05d.png" \
    -c:v libx264 -preset ultrafast -crf 22 -pix_fmt yuv420p "qa/$T.mp4"
  echo -n "  hold<1.0 @540: "
  ffmpeg -nostats -v info -i "qa/$T.mp4" \
    -vf "scale=540:960,tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG" \
    -f null - 2>&1 | grep -o 'YAVG=[0-9.]*' \
    | awk -F= '{n++; if($2+0<1.0) d++} END{if(n>0) printf "%d/%d = %.1f%%\n", d, n, d*100/n; else print "NO_DATA"}'
  python3 - "$T" <<'PY'
import json, subprocess, sys
T=sys.argv[1]
tl=json.load(open('timeline.json'))[T]
for s in tl['scenes']:
    if s['end']-s['start'] < 0.5: continue
    o=subprocess.run(['ffmpeg','-nostats','-v','info','-ss',str(s['start']),'-to',str(s['end']),
        '-i',f'qa/{T}.mp4','-vf','scale=540:960,tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG',
        '-f','null','-'],capture_output=True,text=True).stderr
    v=[float(x.split('=')[1]) for x in o.split('\n') if 'YAVG=' in x]
    if not v: continue
    h=sum(1 for x in v if x<1.0)*100/len(v)
    print(f"  {s['i']:>2} {s['concept']:<14} dur {s['dur']:>4.1f}s hold {h:>5.1f}% {'DEAD' if h>85 else ('slow' if h>70 else 'ok')}")
PY
  rm -rf "qa/f_$T"
done
echo "== sheets =="
for T in $WHICH; do ffmpeg -y -loglevel error -i "qa/$T.mp4" -vf "select='not(mod(n,30))',scale=216:384,tile=6x3" -frames:v 1 "qa/${T}_qa.jpg"; done
ls -lh qa/
kill $SRV 2>/dev/null || true
echo QA_DONE
