set -e
echo "=== PySceneDetect ==="
pip3 install --quiet --break-system-packages scenedetect 2>&1 | tail -2
python3 -c "import scenedetect; print('scenedetect', scenedetect.__version__)"
echo
mkdir -p refs && cd refs
BASE=https://github.com/evilheart660-blip/box/releases/download/refs
for f in premium.motion.mp4 2nd.premium.motion.mp4; do curl -sL -o "$f" "$BASE/$f"; done
ls -la *.mp4
echo
for f in *.mp4; do
  echo "########## $f ##########"
  scenedetect -i "$f" detect-adaptive list-scenes 2>&1 | grep -vE "^\s*$" | head -40
  echo
done
