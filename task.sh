set -e
echo "=== PySceneDetect install (BSD-3) ==="
pip3 install --quiet --break-system-packages "scenedetect[opencv]" 2>&1 | tail -3
scenedetect --version
echo
mkdir -p refs && cd refs
BASE=https://github.com/evilheart660-blip/box/releases/download/refs
for f in premium.motion.mp4 2nd.premium.motion.mp4; do
  curl -sL -o "$f" "$BASE/$f"
done
ls -la
echo
echo "=== CONTENT-AWARE DETECTION (adaptive, not fixed threshold) ==="
for f in *.mp4; do
  echo "--- $f ---"
  scenedetect -i "$f" detect-adaptive list-scenes 2>&1 | grep -E "^\| [0-9]|Duration|FPS" | head -30
  echo
done
