set -e
cd "$BOX_ROOT/reel"
npm install --silent puppeteer-core@23 2>&1 | tail -2
# 1) keys proof
node render.mjs keys 2>&1 | grep -E "INFO|KEY |pageerror" | tail -20
# 2) full 34s render
node render.mjs full 30 frames 2>&1 | tail -5
# 3) encode
sudo apt-get install -y -qq ffmpeg >/dev/null 2>&1 || true
ffmpeg -y -loglevel error -framerate 30 -i frames/f_%05d.png \
  -c:v libx264 -preset slow -crf 12 -tune grain -pix_fmt yuv420p \
  -movflags +faststart measure_v5.mp4
ls -la measure_v5.mp4
ffprobe -v error -show_entries stream=width,height,r_frame_rate,nb_frames -show_entries format=duration -of default=nw=1 measure_v5.mp4
# 4) contact sheet
pip3 install --quiet --break-system-packages pillow >/dev/null 2>&1 || true
python3 - <<'PY'
import glob,os
from PIL import Image
fs=sorted(glob.glob('keys/*.png'))
ims=[Image.open(f).convert('RGB').resize((300,533)) for f in fs]
COLS=5;ROWS=(len(ims)+COLS-1)//COLS
sh=Image.new('RGB',(COLS*302,ROWS*535),(16,16,16))
for i,imm in enumerate(ims): sh.paste(imm,((i%COLS)*302+1,(i//COLS)*535+1))
sh.save('sheet_keys.png'); print('SHEET',os.path.getsize('sheet_keys.png'),sh.size,len(fs))
PY
