#!/usr/bin/env bash
# task_shoot.sh — render keyframe contact sheets for all three trends inside the sandbox.
# Runs in the repo root. Produces work/shoot_out.zip so the artifact actually uploads.
set -uo pipefail

echo "== env =="
node -v; python3 -V
CHROME=$(command -v chromium-browser || command -v chromium || command -v google-chrome || true)
echo "CHROME=$CHROME"
[ -z "$CHROME" ] && { echo "FATAL no chrome"; exit 1; }
export CHROME_BIN="$CHROME"
export PUPPETEER_SKIP_DOWNLOAD=1

mkdir -p work out fonts_check
cd trendreel || { echo "FATAL no trendreel dir"; exit 1; }

echo "== fonts on disk =="
ls -l fonts/ || true
for f in fonts/inter-var.woff2 fonts/deva-var.woff2; do
  [ -f "$f" ] && echo "FONT_OK $f $(stat -c%s "$f")" || echo "FONT_MISSING $f"
done

echo "== npm =="
npm i --no-audit --no-fund puppeteer-core@23 >/dev/null 2>&1 || npm i --no-audit --no-fund puppeteer-core@23
echo "PPTR=$(node -e "console.log(require('puppeteer-core/package.json').version)" 2>/dev/null || echo FAIL)"

echo "== render keyframes =="
FAIL=0
for T in t1 t2 t3; do
  echo "---- $T ----"
  node render_trend.mjs "$T" keys 30 "../work/$T" 2>&1 | tail -40 || FAIL=1
done

echo "== package =="
cd /workspace 2>/dev/null || cd ..
pwd
ls -la work/ 2>/dev/null | head -20
COUNT=$(find work -type f -name '*.jpg' 2>/dev/null | wc -l)
echo "SHOTS=$COUNT"
if [ "$COUNT" -eq 0 ]; then echo "FATAL zero shots produced"; exit 1; fi

# contact sheets (one per trend) if python has PIL
python3 - <<'PY' || echo "PIL_SKIP"
import glob, os
from PIL import Image
for tag in ('t1','t2','t3'):
    fs = sorted(glob.glob(f'work/{tag}/*.jpg'))
    if not fs: print('no files for', tag); continue
    ims = [Image.open(f) for f in fs[:12]]
    tw, th = 270, 480
    cols = min(4, len(ims)); rows = (len(ims)+cols-1)//cols
    sheet = Image.new('RGB', (cols*tw, rows*th), (245,243,239))
    for i, im in enumerate(ims):
        sheet.paste(im.resize((tw,th)), ((i%cols)*tw, (i//cols)*th))
    out = f'work/{tag}_sheet.jpg'
    sheet.save(out, quality=86)
    print('SHEET', out, os.path.getsize(out))
PY

cd work && rm -f ../shoot_out.zip && zip -qr ../shoot_out.zip . && cd ..
ls -l shoot_out.zip && echo "ZIP_OK sizes:"
unzip -l shoot_out.zip | tail -5
# task-id: 1796992749250304598
