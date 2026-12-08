set -uo pipefail
W="${BOX_ROOT:-$GITHUB_WORKSPACE/work}"
cd "$W/reel2" || { echo FATAL_NO_REEL2; exit 9; }
[ -f index.html ] || { echo FATAL_NO_INDEX; exit 9; }
[ -f vo.mp3 ] || { echo FATAL_NO_VO; exit 9; }

echo "=== ENV ==="
node -v; python3 -V
ls -la

if ! command -v ffmpeg >/dev/null; then
  (sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg) >/dev/null 2>&1
fi
command -v ffmpeg >/dev/null || { echo FFMPEG_FAIL; exit 1; }

echo "=== CHROME ==="
CH=$(command -v chromium || command -v chromium-browser || command -v google-chrome || true)
echo "CHROME=$CH"
[ -n "$CH" ] || { echo NO_CHROME; exit 2; }

echo "=== NPM ==="
npm i -q puppeteer-core@23 2>&1 | tail -3 || npm i puppeteer-core 2>&1 | tail -3
node -e "import('puppeteer-core').then(()=>console.log('PPTR_OK'))" || { echo PPTR_FAIL; exit 3; }

export CHROME_BIN="$CH"

echo "=== KEYS ==="
node render.mjs keys 2>&1 | grep -E "INFO|KEY|FATAL|pageerror" | head -30
N=$(ls keys/*.png 2>/dev/null | wc -l)
echo "KEYS_N=$N"
[ "$N" -ge 10 ] || { echo KEYS_FAIL; exit 4; }

echo "=== PACK KEYS ==="
cd "$W" && rm -f keys.zip && zip -q keys.zip reel2/keys/*.png
echo "IMAGE_URL $(ls -la keys.zip | awk '{print $5}')"
echo "=== KEYS_DONE ==="
# task-id: 1796735229035918104
