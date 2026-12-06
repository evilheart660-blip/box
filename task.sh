set -x
sudo apt-get update -qq >/dev/null 2>&1
sudo apt-get install -y -qq ffmpeg >/dev/null 2>&1
echo "APT_RC=$?"
ffmpeg -version | head -1
pip3 install --quiet --break-system-packages pillow >/dev/null 2>&1
python3 - <<'PY'
import PIL
print("PIL_OK", PIL.__version__)
PY
echo "--- chromium headless screenshot ---"
printf '%s' '<body style="margin:0;background:#c33">hi</body>' > /tmp/p.html
chromium --headless --disable-gpu --no-sandbox --hide-scrollbars \
  --screenshot=/tmp/t.png --window-size=300,300 /tmp/p.html 2>&1 | tail -2
ls -la /tmp/t.png
python3 - <<'PY'
from PIL import Image
im = Image.open("/tmp/t.png")
print("SHOT_OK", im.size, im.getpixel((150,150)))
PY
