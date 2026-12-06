set -uo pipefail
echo "=== ffmpeg install (robust) ==="
(sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg) >/dev/null 2>&1
if ! command -v ffmpeg >/dev/null; then
  echo "apt failed, trying static build"
  curl -fsSL https://johnvansickle.com/ffmpeg/releases/ffmpeg-release-amd64-static.tar.xz -o /tmp/ff.tar.xz && \
  mkdir -p /tmp/ffx && tar xf /tmp/ff.tar.xz -C /tmp/ffx --strip-components=1 && \
  sudo cp /tmp/ffx/ffmpeg /tmp/ffx/ffprobe /usr/local/bin/ && echo "static ok"
fi
export PATH=/usr/local/bin:$PATH
echo "FF: $(ffmpeg -version 2>/dev/null|head -1|cut -c1-50)"
command -v ffmpeg || { echo "NO_FFMPEG_ABORT"; exit 1; }
export CHROME_BIN=$(which chromium chromium-browser google-chrome 2>/dev/null|head -1)
cd reel
npm i --silent puppeteer-core 2>&1|tail -1
echo "=== FULL RENDER ==="
node render.mjs full 30 frames 2>&1 | tail -4
echo "frames=$(ls frames/*.png 2>/dev/null|wc -l)"
echo "=== ENCODE ==="
ffmpeg -hide_banner -loglevel error -framerate 30 -i frames/f_%05d.png \
  -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -movflags +faststart MEASURE_v5.mp4 -y 2>&1|tail -3
echo "--- PROOF ---"
ls -la MEASURE_v5.mp4
ffprobe -v error -show_entries format=duration:stream=width,height,r_frame_rate,nb_frames,codec_name -of default=nw=1 MEASURE_v5.mp4
echo "=== CONTACT SHEET (every 2s) ==="
ffmpeg -hide_banner -loglevel error -i MEASURE_v5.mp4 -vf "fps=1/2,scale=260:-2,tile=6x3" -frames:v 1 sheet_v5.png -y 2>&1|tail -2
ls -la sheet_v5.png
echo "=== KEY STILLS SHEET ==="
node render.mjs keys 2>&1|tail -2
ffmpeg -hide_banner -loglevel error -pattern_type glob -i 'keys/*.png' -vf "scale=260:-2,tile=5x3" -frames:v 1 keys_sheet.png -y 2>&1|tail -2
ls -la keys_sheet.png
