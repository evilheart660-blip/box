#!/usr/bin/env bash
# Resolve ffmpeg/ffprobe without apt. npm registry works reliably on these runners.
set -uo pipefail
cd "$(dirname "$0")"

if [ -x ./node_modules/.bin/ffmpeg ]; then :; fi

need_install=0
[ -d node_modules/ffmpeg-static ] || need_install=1
[ -d node_modules/ffprobe-static ] || need_install=1
[ -d node_modules/puppeteer-core ] || need_install=1

if [ "$need_install" = 1 ]; then
  timeout 300 npm i -q --no-audit --no-fund ffmpeg-static@5 ffprobe-static@3 puppeteer-core@23 2>&1 | tail -3 \
    || timeout 300 npm i -q --no-audit --no-fund ffmpeg-static ffprobe-static puppeteer-core 2>&1 | tail -3
fi

FF=$(node -e "process.stdout.write(require('ffmpeg-static')||'')" 2>/dev/null)
FP=$(node -e "process.stdout.write(require('ffprobe-static').path||'')" 2>/dev/null)

[ -n "$FF" ] && [ -f "$FF" ] || { echo "FFMPEG_STATIC_MISSING"; exit 1; }
[ -n "$FP" ] && [ -f "$FP" ] || { echo "FFPROBE_STATIC_MISSING"; exit 1; }
chmod +x "$FF" "$FP" 2>/dev/null || true

cat > ffenv.sh <<EOF
export FFMPEG="$FF"
export FFPROBE="$FP"
EOF
echo "FFMPEG=$FF"
echo "FFPROBE=$FP"
"$FF" -version 2>&1 | head -1
