set -uo pipefail
W="${BOX_ROOT:-$GITHUB_WORKSPACE/work}"
cd "$W/reel2" || exit 9
export CHROME_BIN=$(command -v chromium || command -v chromium-browser || true)
[ -n "$CHROME_BIN" ] || { echo NO_CHROME; exit 2; }
./ffbin.sh >/dev/null 2>&1 || true
[ -d node_modules/puppeteer-core ] || timeout 200 npm i -q --no-audit --no-fund puppeteer-core@23
node probe.mjs 2>&1 | tail -25
# task-id: 1796751482795882395
