set -uo pipefail
sudo apt-get install -y -qq ffmpeg >/dev/null 2>&1
CH=$(which chromium chromium-browser google-chrome 2>/dev/null|head -1)
echo "CHROME: $CH"; echo "FF: $(ffmpeg -version 2>/dev/null|head -1|cut -c1-40)"
export CHROME_BIN="$CH"
echo "pwd=$(pwd)"; ls
cd reel && echo "in $(pwd)" && ls
npm i --silent puppeteer-core 2>&1|tail -2
echo "=== KEYS ==="
timeout 420 node render.mjs keys 2>&1 | tail -20 || echo "KEYS_FAILED"
ls keys 2>/dev/null | wc -l
echo "=== FULL 30fps ==="
timeout 2400 node render.mjs full 30 frames 2>&1 | tail -8 || echo "FULL_FAILED"
ls frames 2>/dev/null | wc -l
echo "=== ENCODE ==="
if ls frames/*.png >/dev/null 2>&1; then
ffmpeg -hide_banner -loglevel error -framerate 30 -i frames/f_%05d.png -c:v libx264 -crf 17 -pix_fmt yuv420p -movflags +faststart MEASURE_v5.mp4 -y 2>&1|tail -3
ls -la MEASURE_v5.mp4
ffprobe -v error -show_entries format=duration:stream=width,height,r_frame_rate,nb_frames -of default=nw=1 MEASURE_v5.mp4
ffmpeg -hide_banner -loglevel error -i MEASURE_v5.mp4 -vf "fps=1/2.4,scale=280:-2,tile=4x4" -frames:v 1 sheet_v5.png -y 2>&1|tail -2
ls -la sheet_v5.png
else echo NO_FRAMES; fi
