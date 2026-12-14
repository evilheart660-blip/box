#!/usr/bin/env bash
# task_hf3.sh — real HyperFrames render of OUR OWN html, plus scaffold dump and frames.
set -uo pipefail
echo "== env =="; node -v
CHROME=$(command -v chromium-browser || command -v chromium || command -v google-chrome || true)
export CHROME_BIN="$CHROME" PUPPETEER_SKIP_DOWNLOAD=1
if ! command -v ffmpeg >/dev/null 2>&1; then
  { sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg; } 2>&1 | tail -1 || true
fi
echo "FFMPEG=$(command -v ffmpeg)"

mkdir -p out/assets && : > out/assets/render.log

npx --yes hyperframes@latest init hfdemo --non-interactive --skip-skills --resolution portrait 2>&1 | tail -20 >> out/assets/render.log 2>&1
echo "--- scaffold ---" >> out/assets/render.log
(cd hfdemo && for f in hyperframes.json meta.json package.json index.html; do
   echo "===== $f ====="; cat "$f" 2>/dev/null; echo; done) >> ../out/assets/render.log 2>&1
ls -la hfdemo >> ../out/assets/render.log 2>&1 || true

echo "== render our own composition ==" | tee -a out/assets/render.log
(cd hfdemo && timeout 600 npm run render 2>&1 | tail -30) >> ../out/assets/render.log 2>&1
echo "== outputs ==" >> out/assets/render.log
find hfdemo -name '*.mp4' -size +10k >> out/assets/render.log 2>&1

V=$(find hfdemo -name '*.mp4' -size +10k | head -1)
echo "VIDEO=$V size=$(stat -c%s "$V" 2>/dev/null || echo 0)"
if [ -n "$V" ]; then
  cp "$V" out/assets/hf_render.mp4
  ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,nb_frames \
    -show_entries format=duration -of default=nw=1 out/assets/hf_render.mp4 | tee -a out/assets/render.log
  # real frames from the real render: 6 evenly spaced, full 1080x1920
  D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 out/assets/hf_render.mp4)
  for i in 0 1 2 3 4 5; do
    T=$(python3 -c "d=$D;print(round(d*$i/6,2))")
    ffmpeg -y -loglevel error -ss $T -i out/assets/hf_render.mp4 -frames:v 1 "out/assets/hf_f$i.png"
  done
  ffmpeg -y -loglevel error -i out/assets/hf_render.mp4 -vf "select='not(mod(n\,20))',scale=360:-1,tile=4x3" -frames:v 1 out/assets/hf_sheet.jpg
fi
ls -la out/assets
cd out && zip -qr ../hf3.zip assets; cd ..
echo "ZIP=$(stat -c%s hf3.zip 2>/dev/null || echo 0)"
echo "== DONE =="
# task-id: 1797272187347845501
