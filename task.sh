#!/usr/bin/env bash
set -uo pipefail
echo ==env==
node -v 2>/dev/null || true
python3 -V
df -h / | tail -1
sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg libgl1 libegl1 libxkbcommon0 libdbus-1-3 libfontconfig1 xz-utils 2>&1 | tail -2 || true
command -v ffmpeg || { echo FATAL_no_ffmpeg; exit 1; }
mkdir -p natron_in natron_out_py natron_out
URL=https://github.com/NatronGitHub/Natron/releases/download/natron_testing/Natron-RB-2.6-Linux-x86_64.tar.xz
echo ==download==
curl -sI $URL | grep -iE 'HTTP/|content-length' | tail -5
curl -L -o natron.tar.xz $URL && ls -lh natron.tar.xz || { echo FATAL_download; exit 1; }
mkdir -p natron_bin
tar -xf natron.tar.xz -C natron_bin
find natron_bin -maxdepth 4 -name 'NatronRenderer*' | head
BIN=$(find natron_bin -type f -name 'NatronRenderer' | head -1)
echo BIN=$BIN
[ -z $BIN ] && { echo FATAL_no_binary; exit 1; }
chmod +x $BIN || true
export LIBGL_ALWAYS_SOFTWARE=1
export QT_QPA_PLATFORM=offscreen
$BIN --version 2>&1 | head -5
echo ==gen_input==
ffmpeg -y -loglevel error -f lavfi -i testsrc2=size=540x960:rate=30:duration=0.34 -frames:v 10 natron_in/f_%04d.png
ls natron_in | head -3
cat > natron_build.py <<'PY'
import os
os.makedirs(os.path.abspath('natron_out_py'), exist_ok=True)
reader = app.createReader(os.path.abspath('natron_in/f_####.png'))
writer = app.createWriter(os.path.abspath('natron_out_py/f_####.png'))
try:
    writer.getParam('formatType').setValue(0)
    print('FORMAT_INPUT_OK')
except Exception as e:
    print('FORMAT_FAIL', e)
writer.connectInput(0, reader)
print('GRAPH_OK')
PY
echo ==natron_render==
timeout 300 $BIN natron_build.py 1-10 2>&1 | tail -40
ls -lh natron_out_py | head
N=$(ls natron_out_py/*.png 2>/dev/null | wc -l)
echo OUT_FRAMES=$N
cp natron_out_py/*.png natron_out/ 2>/dev/null || true
ffmpeg -y -loglevel error -framerate 30 -i natron_out/f_%04d.png -c:v libx264 -pix_fmt yuv420p natron_out/test.mp4
[ -s natron_out/test.mp4 ] && ffprobe -v error -show_entries format=duration -show_entries stream=width,height,nb_frames -of default=nw=1 natron_out/test.mp4
echo NATRON_TEST_DONE
# task-id: 1797073255494636951
