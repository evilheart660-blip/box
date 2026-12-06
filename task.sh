set -uo pipefail
(sudo apt-get install -y -qq ffmpeg zip) >/dev/null 2>&1
export PATH=/usr/local/bin:$PATH
export CHROME_BIN=$(which chromium chromium-browser google-chrome 2>/dev/null|head -1)
cd reel
npm i --silent puppeteer-core 2>&1|tail -1
node render.mjs full 30 frames 2>&1|tail -2
node render.mjs keys 2>&1|tail -1
W=/home/runner/work/box/box/work
ffmpeg -hide_banner -loglevel error -framerate 30 -i frames/f_%05d.png -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -movflags +faststart "$W/MEASURE_v5.mp4" -y
ffmpeg -hide_banner -loglevel error -i "$W/MEASURE_v5.mp4" -vf "fps=1/2,scale=260:-2,tile=6x3" -frames:v 1 "$W/sheet_v5.png" -y
ffmpeg -hide_banner -loglevel error -pattern_type glob -i 'keys/*.png' -vf "scale=250:-2,tile=5x3" -frames:v 1 "$W/keys_sheet.png" -y
cd "$W" && zip -q deliver.zip MEASURE_v5.mp4 sheet_v5.png keys_sheet.png
echo "--- DELIVERABLE ---"; ls -la deliver.zip
ffprobe -v error -show_entries format=duration:stream=width,height,r_frame_rate,nb_frames -of default=nw=1 MEASURE_v5.mp4
