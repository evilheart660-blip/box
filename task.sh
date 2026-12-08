set -uo pipefail
W="${BOX_ROOT:-$GITHUB_WORKSPACE/work}"
cd "$W/reel2" || { echo FATAL_NO_REEL2; exit 9; }
[ -f index.html ] || { echo FATAL_NO_INDEX; exit 9; }
[ -f vo.mp3 ] || { echo FATAL_NO_VO; exit 9; }
echo "=== T0 ==="; date -u +%H:%M:%S

if ! command -v ffmpeg >/dev/null; then
  echo "NO_FFMPEG installing"
  timeout 200 sudo apt-get update -qq >/dev/null 2>&1 || echo "apt-update-slow"
  timeout 200 sudo apt-get install -y -qq ffmpeg >/dev/null 2>&1 || echo "apt-install-slow"
fi
if ! command -v ffmpeg >/dev/null; then
  echo "apt failed, trying static build"
  timeout 240 bash -c 'curl -sL https://johnvansickle.com/ffmpeg/releases/ffmpeg-release-amd64-static.tar.xz -o /tmp/ff.tar.xz && mkdir -p /tmp/ffx && tar -xJf /tmp/ff.tar.xz -C /tmp/ffx --strip-components=1 && cp /tmp/ffx/ffmpeg /tmp/ffx/ffprobe /usr/local/bin/ && chmod +x /usr/local/bin/ffmpeg /usr/local/bin/ffprobe' 2>&1 || echo "static-failed"
fi
command -v ffmpeg >/dev/null && echo "FFMPEG=$(command -v ffmpeg)" || { echo NO_FFMPEG_FATAL; exit 1; }

CH=$(command -v chromium || command -v chromium-browser || command -v google-chrome-stable || true)
[ -n "$CH" ] || { echo NO_CHROME; exit 2; }
export CHROME_BIN="$CH"; echo "CHROME=$CH"

if ! node -e "import('puppeteer-core').then(()=>process.exit(0)).catch(()=>process.exit(1))" 2>/dev/null; then
  timeout 180 npm i -q --no-audit --no-fund puppeteer-core@23 >/dev/null 2>&1 || true
fi
node -e "import('puppeteer-core').then(()=>console.log('PPTR_OK'))" || { echo PPTR_FAIL; exit 3; }
echo "=== T1 ==="; date -u +%H:%M:%S

echo "=== FULL RENDER ==="
rm -rf frames && mkdir -p frames
timeout 900 node render.mjs full 30 frames 2>&1 | tail -8
NF=$(ls frames/*.png 2>/dev/null | wc -l)
echo "FRAMES=$NF"
[ "$NF" -ge 990 ] || { echo RENDER_FAIL n=$NF; exit 4; }
echo "=== T2 ==="; date -u +%H:%M:%S

echo "=== ENCODE ==="
ffmpeg -hide_banner -loglevel error -y -framerate 30 -i frames/f%05d.png \
  -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -profile:v high -level 4.2 \
  -x264-params "keyint=60:min-keyint=30:scenecut=0" video_only.mp4
[ -s video_only.mp4 ] || { echo ENCODE_FAIL; exit 5; }
echo "VIDEO $(ffprobe -v error -show_entries format=duration:stream=width,height,nb_frames -of default=nw=1 video_only.mp4 | tr '\n' ' ')"
echo "=== T3 ==="; date -u +%H:%M:%S

echo "=== MUX ==="
ffmpeg -hide_banner -loglevel error -y -i video_only.mp4 -i vo.mp3 \
  -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart MEASURE_BUILD.mp4
[ -s MEASURE_BUILD.mp4 ] || { echo MUX_FAIL; exit 6; }
ls -la MEASURE_BUILD.mp4
ffprobe -v error -show_entries format=duration,size:stream=codec_name,width,height,r_frame_rate -of default=nw=1 MEASURE_BUILD.mp4
echo "=== T4 ==="; date -u +%H:%M:%S

echo "=== CONTACT SHEET ==="
ffmpeg -hide_banner -loglevel error -y -i MEASURE_BUILD.mp4 -vf "fps=0.45,scale=300:-1,tile=7x3" -frames:v 1 contact.png || true
ls -la contact.png 2>/dev/null

cd "$W" && rm -f master.zip && zip -q master.zip reel2/MEASURE_BUILD.mp4 reel2/contact.png 2>/dev/null
ls -la master.zip
echo "=== MASTER_OK ==="
# task-id: 1796743563671834236
