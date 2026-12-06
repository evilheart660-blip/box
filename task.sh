set -uo pipefail
sudo apt-get update -qq >/dev/null 2>&1
sudo apt-get install -y -qq ffmpeg chromium-browser fonts-inter >/dev/null 2>&1 || sudo apt-get install -y -qq ffmpeg chromium >/dev/null 2>&1
echo "CHROME: $(which chromium chromium-browser 2>/dev/null|head -1)"
echo "FF: $(ffmpeg -version 2>/dev/null|head -1)"
cd work/reel
npm i --silent puppeteer-core 2>&1 | tail -2
export CHROME_BIN=$(which chromium chromium-browser 2>/dev/null|head -1)
echo "=== KEYS (proof stills) ==="
timeout 300 node render.mjs keys 2>&1 | tail -20
ls keys | wc -l
echo "=== FULL RENDER 30fps ==="
timeout 1800 node render.mjs full 30 frames 2>&1 | tail -6
ls frames | wc -l
echo "=== encode ==="
ffmpeg -hide_banner -loglevel error -framerate 30 -i frames/f_%05d.png -c:v libx264 -crf 17 -pix_fmt yuv420p -movflags +faststart MEASURE_v5.mp4 -y 2>&1|tail -3
ls -la MEASURE_v5.mp4
ffprobe -v error -show_entries format=duration:stream=width,height,r_frame_rate,nb_frames -of default=nw=1 MEASURE_v5.mp4
echo "=== contact sheet ==="
ffmpeg -hide_banner -loglevel error -i MEASURE_v5.mp4 -vf "fps=1/2.4,scale=300:-2,tile=4x4" -frames:v 1 sheet_v5.png -y 2>&1|tail -2
ls -la sheet_v5.png
