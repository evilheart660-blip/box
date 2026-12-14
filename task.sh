#!/usr/bin/env bash
# task_hf2.sh — REAL HyperFrames render: HTML in, MP4 out, on camera.
set -uo pipefail
echo "== env =="; df -h / | tail -1
NODE_OK=$(node -e "const v=process.versions.node.split('.').map(Number);console.log(v[0]>22||(v[0]==22&&v[1]>=19)?1:0)" 2>/dev/null || echo 0)
if [ "$NODE_OK" != "1" ]; then
  curl -fsSL --retry 3 -o /tmp/n.tar.xz https://nodejs.org/dist/v22.19.0/node-v22.19.0-linux-x64.tar.xz \
    && tar -xJf /tmp/n.tar.xz -C /tmp && export PATH="/tmp/node-v22.19.0-linux-x64/bin:$PATH"
fi
echo "NODE=$(node -v 2>/dev/null) NPM=$(npm -v 2>/dev/null)"
if ! command -v ffmpeg >/dev/null 2>&1; then
  { sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg; } 2>&1 | tail -2 || true
fi
echo "FFMPEG=$(command -v ffmpeg) $(ffmpeg -version 2>/dev/null | head -1)"
CHROME=$(command -v chromium-browser || command -v chromium || command -v google-chrome || true)
export PUPPETEER_SKIP_DOWNLOAD=1; [ -n "$CHROME" ] && export CHROME_BIN="$CHROME"
echo "CHROME=$CHROME"
mkdir -p out/assets
LOG=out/assets/cli2.log; : > "$LOG"

{
  echo "## version"
  npx --yes hyperframes@latest --version 2>&1 | tail -3
  echo
  echo "## init (non-interactive)"
  npx --yes hyperframes@latest init reelproof --non-interactive --skip-skills --resolution landscape 2>&1 | tail -30
  echo
  echo "## tree"
  find reelproof -maxdepth 2 -type f 2>/dev/null | sed 's/^/  /' | head -30
  echo
  echo "## render (local)"
  ( cd reelproof && timeout 900 npx --yes hyperframes@latest render 2>&1 | tail -50 )
  echo
  echo "## outputs"
  find reelproof -type f \( -name '*.mp4' -o -name '*.webm' -o -name '*.png' \) -size +10k 2>/dev/null | head -20
} >> "$LOG" 2>&1

echo "== log =="; tail -60 "$LOG"
echo "CLI_LOG_BYTES=$(stat -c%s "$LOG")"

# collect the rendered video (proof: HTML -> MP4)
find reelproof -size +50k \( -name '*.mp4' -o -name '*.webm' \) -exec cp -v {} out/assets/ \; 2>/dev/null
for f in out/assets/*.mp4 out/assets/*.webm; do
  [ -f "$f" ] || continue
  echo "VIDEO=$f size=$(stat -c%s "$f")"
  ffprobe -v error -select_streams v:0 -show_entries stream=width,height,codec_name,r_frame_rate \
    -show_entries format=duration -of default=nw=1 "$f"
done

# also capture the cli help + a real frame strip if a video exists
if ls out/assets/*.mp4 >/dev/null 2>&1; then
  V=$(ls out/assets/*.mp4 | head -1)
  ffmpeg -y -loglevel error -i "$V" -vf "select='not(mod(n\,8))',scale=360:-1,tile=4x3" -frames:v 1 out/assets/render_sheet.jpg 2>&1 | tail -2
  echo "SHEET=$(stat -c%s out/assets/render_sheet.jpg 2>/dev/null || echo 0)"
fi

cd out && zip -qr ../hf_proof2.zip assets 2>/dev/null; cd ..
echo "ZIP=$(stat -c%s hf_proof2.zip 2>/dev/null || echo 0)"
echo "== DONE =="
# task-id: 1797266747723297207
