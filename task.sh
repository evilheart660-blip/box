#!/usr/bin/env bash
# task_shoot.sh — real screenshots + keyframe contact sheets for t1/t2/t3.
# Serves trendreel over http://127.0.0.1 so fonts/modules/assets never hit
# file:// restrictions (that was the "A network error occurred" font failure).
set -uo pipefail

echo "== env =="
node -v; python3 -V; pwd
CHROME=$(command -v chromium-browser || command -v chromium || command -v google-chrome || true)
echo "CHROME=$CHROME"
[ -z "$CHROME" ] && { echo "FATAL no chrome"; exit 1; }
export CHROME_BIN="$CHROME"
export PUPPETEER_SKIP_DOWNLOAD=1

npm i --no-audit --no-fund puppeteer-core@23 >/dev/null 2>&1 || npm i --no-audit --no-fund puppeteer-core@23
echo "PPTR=$(node -e "console.log(require('puppeteer-core/package.json').version)" 2>/dev/null || echo FAIL)"

cd trendreel || { echo "FATAL no trendreel dir"; exit 1; }

echo "== fonts: convert woff2 -> ttf and install system-wide =="
pip install --quiet fonttools brotli 2>&1 | tail -3 || echo "PIP_WARN"
python3 build_fonts.py 2>&1 | tail -12
mkdir -p ~/.fonts
python3 - <<'PY'
import base64, re, pathlib
root = pathlib.Path('.')
for tag, out in (('t1','Inter'),('t1','NotoDeva')):
    pass
# pull the two data URIs straight back out of t1.html and drop real files on disk
html = (root/'t1.html').read_text()
for fam, fn in (('Inter','/tmp/inter.ttf'), ('NotoDeva','/tmp/deva.ttf')):
    m = re.search(r"font-family:'"+fam+r"';src:url\(data:font/ttf;base64,([^)]+)\)", html)
    if not m:
        print('NO_B64', fam); continue
    data = base64.b64decode(m.group(1))
    pathlib.Path(fn).write_bytes(data)
    print('WROTE', fn, len(data))
PY
for f in /tmp/inter.ttf /tmp/deva.ttf; do
  [ -f "$f" ] && cp "$f" ~/.fonts/$(basename $f)
done
ls -l ~/.fonts/ 2>/dev/null
fc-cache -f >/dev/null 2>&1 || echo "FC_CACHE_WARN"
fc-list 2>/dev/null | grep -icE "inter|noto" | xargs -I{} echo "FC_FONTS={}" || echo "FC_MISSING"

echo "== static server =="
PORT=8199
python3 -m http.server $PORT --bind 127.0.0.1 >/tmp/srv.log 2>&1 &
SRV=$!
OK=0
for i in $(seq 1 40); do
  if curl -sf "http://127.0.0.1:$PORT/t1.html" -o /dev/null; then OK=1; break; fi
  sleep 0.3
done
[ "$OK" = 1 ] && echo "SERVER_OK" || { echo "FATAL server down"; cat /tmp/srv.log; exit 1; }
export BASE_URL="http://127.0.0.1:$PORT"

echo "== real screenshots (raw assets) =="
node shoot.mjs 2>&1 | tail -25
ASSET_N=$(ls assets/*.png 2>/dev/null | wc -l)
echo "ASSET_COUNT=$ASSET_N"

echo "== keyframes =="
OUTROOT="$PWD/_shots"
rm -rf "$OUTROOT"; mkdir -p "$OUTROOT"
for T in t1 t2 t3; do
  echo "---- $T ----"
  node render_trend.mjs "$T" keys 30 "$OUTROOT/$T" 2>&1 | tail -40
done

COUNT=$(find "$OUTROOT" \( -name '*.jpg' -o -name '*.png' \) | wc -l)
echo "SHOTS=$COUNT"
kill $SRV 2>/dev/null || true

[ "$COUNT" -eq 0 ] && { echo "FATAL zero shots"; exit 1; }

echo "== contact sheets =="
python3 - "$OUTROOT" <<'PY' || echo "PIL_SKIP"
import glob, os, sys
from PIL import Image, ImageDraw
root = sys.argv[1]
for tag in ('t1','t2','t3'):
    fs = sorted(glob.glob(f'{root}/{tag}/*.jpg')) or sorted(glob.glob(f'{root}/{tag}/*.png'))
    if not fs:
        print('no files for', tag); continue
    ims = [Image.open(f) for f in fs]
    tw, th = 216, 384
    cols = 6; rows = (len(ims)+cols-1)//cols
    sheet = Image.new('RGB', (cols*tw, rows*(th+22)), (245,243,239))
    d = ImageDraw.Draw(sheet)
    for i, im in enumerate(ims):
        x, y = (i%cols)*tw, (i//cols)*(th+22)
        sheet.paste(im.convert('RGB').resize((tw,th)), (x, y))
        d.text((x+4, y+th+4), os.path.basename(fs[i])[:31], fill=(17,17,17))
    out = f'{root}/{tag}_sheet.jpg'
    sheet.save(out, quality=88)
    print('SHEET', out, os.path.getsize(out), 'from', len(ims), 'frames')
PY

echo "== package =="
cd "${BOX_ROOT:-..}" 2>/dev/null || cd ..
pwd
rm -f shoot_out.zip
zip -qr shoot_out.zip trendreel/_shots trendreel/assets 2>/dev/null || true
ls -l shoot_out.zip 2>/dev/null || echo "ZIP_MISSING"
echo "ZIP_ENTRIES=$(unzip -l shoot_out.zip 2>/dev/null | tail -1)"
echo "DONE_OK"
# task-id: 1796997380122936560
