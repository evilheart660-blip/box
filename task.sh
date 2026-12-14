#!/usr/bin/env bash
# task_three.sh — verify pinned three.js renders in headless chromium (software WebGL)
set -uo pipefail
echo "== env =="; node -v
CHROME=$(command -v chromium-browser || command -v chromium || command -v google-chrome || true)
echo "CHROME=$CHROME"; [ -z "$CHROME" ] && { echo "FATAL no chrome"; exit 1; }
export CHROME_BIN="$CHROME" PUPPETEER_SKIP_DOWNLOAD=1
npm i --no-audit --no-fund puppeteer-core@23 >/dev/null 2>&1
cd trendreel || exit 1
ls -la vendor/three
node three_smoke.mjs 2>&1 | tail -25
echo "--- files ---"
ls -la three_proof 2>/dev/null
mkdir -p ../out/assets && cp three_proof/*.png ../out/assets/ 2>/dev/null
cd ../out && zip -qr ../three_proof.zip assets 2>/dev/null; cd ..
echo "ZIP=$(stat -c%s three_proof.zip 2>/dev/null || echo 0)"
echo "== DONE =="
# task-id: 1797270297397116465
