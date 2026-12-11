#!/usr/bin/env bash
set -uo pipefail
echo "=== STAGE ENV ==="
node -v; npm -v
nproc; free -g | head -2

# ---------- chromium ----------
if ! command -v chromium-browser >/dev/null && ! command -v chromium >/dev/null; then
  echo "=== INSTALL CHROMIUM ==="
  sudo apt-get update -qq
  sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq chromium-browser fonts-noto-color-emoji 2>&1 | tail -3 \
   || sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq chromium 2>&1 | tail -3
fi
CHROME="$(command -v chromium-browser || command -v chromium || echo /usr/bin/chromium)"
echo "CHROME=$CHROME"
export CHROME_BIN="$CHROME"
"$CHROME" --version || true

# ---------- puppeteer ----------
if [ ! -d node_modules/puppeteer-core ]; then
  echo "=== NPM INSTALL ==="
  npm init -y >/dev/null 2>&1
  npm install --no-audit --no-fund puppeteer-core@23 2>&1 | tail -3
fi
node -e "import('puppeteer-core').then(()=>console.log('PPTR_OK')).catch(e=>console.log('PPTR_FAIL',e.message))"

cd trendreel

# ---------- 1. real screenshots ----------
echo "=== SHOOT ==="
node shoot.mjs 2>&1 | tail -20
echo "--- assets ---"
ls -la assets/ 2>/dev/null

# ---------- 2. keyframe probes ----------
echo "=== KEYS T1 ==="
node render_trend.mjs t1 keys 2>&1 | tail -45

echo "=== DONE ==="
# task-id: 1796988154220594821
