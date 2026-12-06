set -e
echo "=== install ==="
pip3 install --quiet --break-system-packages scenedetect[opencv] 2>&1 | tail -3
scenedetect --version
echo
echo "=== ALL 6 REFS: scene boundary detection ==="
cd "$BOX_ROOT/refs"
for f in *.mp4; do
  echo "--- $f ---"
  scenedetect -i "$f" detect-content --threshold 27 list-scenes 2>&1 | grep -E "^\| [0-9]" | head -40
  echo
done
