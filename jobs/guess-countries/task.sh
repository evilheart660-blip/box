#!/usr/bin/env bash
set -euo pipefail
ROOT="${GITHUB_WORKSPACE:-$PWD}"
cd "$ROOT"
mkdir -p logs jobs/guess-countries/out

echo "== Install LumReels on the public Box runner =="
git clone --depth 1 https://github.com/lumtekvn/lumreels.git /tmp/lumreels
cd /tmp/lumreels
npm install --no-audit --no-fund
node cli.mjs --help > "$ROOT/logs/lumreels-help.txt" 2>&1 || true
echo "LUMREELS_INSTALLED"
cd "$ROOT"

echo "== System dependencies =="
sudo apt-get update -qq
sudo apt-get install -y -qq ffmpeg espeak-ng fonts-dejavu-core
ffmpeg -version | head -1
node -v
python --version

echo "== Kokoro local English TTS =="
python -m pip install --upgrade pip
python -m pip install kokoro soundfile pillow numpy

echo "== Render 10-country quiz =="
python jobs/guess-countries/render.py 2>&1 | tee logs/guess-countries-render.log

echo "== Validate deliverable =="
test -s jobs/guess-countries/out/guess-countries.mp4
ffprobe -v error -show_entries format=duration,size -show_entries stream=width,height,r_frame_rate -of json jobs/guess-countries/out/guess-countries.mp4 | tee jobs/guess-countries/out/ffprobe.json
echo "VIDEO_READY jobs/guess-countries/out/guess-countries.mp4"
