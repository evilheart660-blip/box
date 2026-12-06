set -e
cd "$BOX_ROOT/reel"
node -v
npm install --silent puppeteer-core@23 2>&1 | tail -3
node render.mjs keys 2>&1 | tail -40
pip3 install --quiet --break-system-packages pillow >/dev/null 2>&1 || true
python3 - <<'PY'
import glob, os
from PIL import Image
fs = sorted(glob.glob('keys/*.png'))
print('frames', len(fs))
if not fs: raise SystemExit('NO FRAMES')
ims = [Image.open(f).convert('RGB').resize((300,533)) for f in fs]
COLS=5; ROWS=(len(ims)+COLS-1)//COLS
sheet = Image.new('RGB',(COLS*302, ROWS*535),(16,16,16))
for i,im in enumerate(ims):
    sheet.paste(im, ((i%COLS)*302+1, (i//COLS)*535+1))
sheet.save('sheet_keys.png')
print('SHEET', os.path.getsize('sheet_keys.png'), sheet.size)
PY
