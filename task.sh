set -uo pipefail
(sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg) >/dev/null 2>&1
export PATH=/usr/local/bin:$PATH
command -v ffmpeg >/dev/null || { echo NO_FF; exit 1; }
export CHROME_BIN=$(which chromium chromium-browser google-chrome 2>/dev/null|head -1)
cd reel
npm i --silent puppeteer-core 2>&1|tail -1
node render.mjs full 30 frames 2>&1 | tail -2
echo "frames=$(ls frames/*.png|wc -l)"
ffmpeg -hide_banner -loglevel error -framerate 30 -i frames/f_%05d.png \
  -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -movflags +faststart /home/runner/work/box/box/work/MEASURE_v5.mp4 -y
ffmpeg -hide_banner -loglevel error -i /home/runner/work/box/box/work/MEASURE_v5.mp4 -vf "fps=1/2,scale=260:-2,tile=6x3" -frames:v 1 /home/runner/work/box/box/work/sheet_v5.png -y
node render.mjs keys 2>&1|tail -1
ffmpeg -hide_banner -loglevel error -pattern_type glob -i 'keys/*.png' -vf "scale=250:-2,tile=5x3" -frames:v 1 /home/runner/work/box/box/work/keys_sheet.png -y
cd /home/runner/work/box/box/work
echo "--- PROOF ---"
ls -la MEASURE_v5.mp4 sheet_v5.png keys_sheet.png
ffprobe -v error -show_entries format=duration,size:stream=width,height,r_frame_rate,nb_frames,codec_name -of default=nw=1 MEASURE_v5.mp4
