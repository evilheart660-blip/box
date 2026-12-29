set -uo pipefail
W="${BOX_ROOT:-$GITHUB_WORKSPACE/work}"
cd "$W/reel2" || { echo FATAL_NO_REEL2; exit 9; }
[ -f index.html ] || { echo FATAL_NO_INDEX; exit 9; }
[ -f vo.mp3 ] || { echo FATAL_NO_VO; exit 9; }

echo "=== RULE ZERO GATE ==="
python3 rule0_gate.py || { echo RULE_ZERO_FAIL; exit 8; }

echo "=== T0 ==="; date -u +%H:%M:%S

export CHROME_BIN=$(command -v chromium || command -v chromium-browser || command -v google-chrome-stable || true)
[ -n "$CHROME_BIN" ] || { echo NO_CHROME; exit 2; }
echo "CHROME=$CHROME_BIN"

./ffbin.sh || { echo FFBIN_FAIL; exit 1; }
source ./ffenv.sh
"$FFMPEG" -version 2>&1 | head -1 || { echo FFMPEG_BROKEN; exit 1; }
echo "=== T1 ==="; date -u +%H:%M:%S

python3 -c "
import subprocess, re, sys, os
ff = os.environ.get('FFPROBE') or 'ffprobe'
d = float(subprocess.run([ff,'-v','error','-show_entries','format=duration','-of','csv=p=0','vo.mp3'],
                         capture_output=True,text=True).stdout.strip())
h = open('index.html',encoding='utf-8').read()
m = re.search(r'const DUR = ([0-9.]+);', h)
dur = float(m.group(1))
print(f'VO={d:.3f}s DUR={dur:.3f}s delta={abs(d-dur):.3f}')
sys.exit(0 if abs(d-dur) < 0.35 else 1)
" || { echo VO_DURATION_MISMATCH; exit 7; }

node -e "import('puppeteer-core').then(()=>console.log('PPTR_OK'))" 2>/dev/null || {
  timeout 200 npm i -q --no-audit --no-fund puppeteer-core@23 >/dev/null 2>&1
  node -e "import('puppeteer-core').then(()=>console.log('PPTR_OK'))" || { echo PPTR_FAIL; exit 3; }
}

echo "=== FULL RENDER ==="
rm -rf frames && mkdir -p frames
timeout 1200 node render.mjs full 30 frames 2>&1 | tail -5
NF=$(ls frames/*.png 2>/dev/null | wc -l)
echo "FRAMES=$NF"
EXP=$(python3 -c "import re;h=open('index.html',encoding='utf-8').read();print(int(float(re.search(r'const DUR = ([0-9.]+);',h).group(1))*30)-3)")
echo "EXPECTED_MIN=$EXP"
[ "$NF" -ge "$EXP" ] || { echo RENDER_FAIL n=$NF exp=$EXP; exit 4; }
echo "=== T2 ==="; date -u +%H:%M:%S

echo "=== ENCODE ==="
FPNG=$(ls frames/*.png 2>/dev/null | head -1)
echo "FIRST_FRAME=$FPNG"
[ -n "$FPNG" ] || { echo NO_FRAMES; exit 5; }
"$FFMPEG" -hide_banner -loglevel error -y -framerate 30 -start_number 0 -i frames/f_%05d.png \
  -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -profile:v high -level 4.2 \
  -x264-params "keyint=60:min-keyint=30:scenecut=0" video_only.mp4
[ -s video_only.mp4 ] || { echo ENCODE_FAIL; exit 5; }
ls -la video_only.mp4
echo "=== T3 ==="; date -u +%H:%M:%S

echo "=== MUX ==="
"$FFMPEG" -hide_banner -loglevel error -y -i video_only.mp4 -i vo.mp3 \
  -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart MEASURE_BUILD.mp4
[ -s MEASURE_BUILD.mp4 ] || { echo MUX_FAIL; exit 6; }
ls -la MEASURE_BUILD.mp4
"$FFPROBE" -v error -show_entries format=duration,size:stream=codec_name,width,height,r_frame_rate,nb_frames \
  -of default=nw=1 MEASURE_BUILD.mp4
echo "=== T4 ==="; date -u +%H:%M:%S

echo "=== CONTACT ==="
"$FFMPEG" -hide_banner -loglevel error -y -i MEASURE_BUILD.mp4 -vf "fps=0.45,scale=300:-1,tile=7x3" -frames:v 1 contact.png || true
ls -la contact.png 2>/dev/null

cd "$W" && rm -f master.zip && zip -q master.zip reel2/MEASURE_BUILD.mp4 reel2/contact.png 2>/dev/null
ls -la master.zip
echo "=== MASTER_OK ==="
