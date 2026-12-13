#!/usr/bin/env bash
# Render the daily carousel slides only (no reel) and upload them.
set -u
command -v node >/dev/null 2>&1 || { echo "FATAL no node"; exit 1; }
CHROME=$(command -v chromium-browser || command -v chromium || command -v google-chrome || true)
echo "CHROME=$CHROME"; [ -z "$CHROME" ] && { echo "FATAL no chrome"; exit 1; }
export CHROME_BIN="$CHROME"; export PUPPETEER_SKIP_DOWNLOAD=1
npm i --no-audit --no-fund puppeteer-core@23 >/dev/null 2>&1
cd trendreel || { echo "FATAL no trendreel"; exit 1; }
python3 wire_fonts.py 2>&1 | tail -2
PORT=8256
python3 -m http.server $PORT --bind 127.0.0.1 >/tmp/srv.log 2>&1 & SRV=$!
OK=0
for i in $(seq 1 40); do curl -sf "http://127.0.0.1:$PORT/carousel.html" -o /dev/null && { OK=1; break; }; sleep 0.3; done
[ "$OK" = 1 ] && echo SERVER_OK || { echo "FATAL server down"; cat /tmp/srv.log; exit 1; }
export BASE_URL="http://127.0.0.1:$PORT"
mkdir -p out_carousel
node shoot_carousel.mjs out_carousel 2>&1 | tail -4
cp carousel_caption.txt out_carousel/ 2>/dev/null || true
echo "CAROUSEL_PNGS=$(ls out_carousel/*.png 2>/dev/null | wc -l)"
# task-id: 1797140035317376952
