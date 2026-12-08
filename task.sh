set -uo pipefail
W="${BOX_ROOT:-$GITHUB_WORKSPACE/work}"
cd "$W/reel2" || { echo FATAL_NO_REEL2; exit 9; }
[ -f index.html ] || { echo FATAL_NO_INDEX; exit 9; }

python3 keyt.py 13.4,14.6,16.0,17.5
grep -n "const KEY_T" render.mjs

if ! command -v ffmpeg >/dev/null; then
  (sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg) >/dev/null 2>&1
fi
CH=$(command -v chromium || command -v chromium-browser || true)
echo "CHROME=$CH"
export CHROME_BIN="$CH"
npm i -q puppeteer-core@23 >/dev/null 2>&1 || npm i puppeteer-core >/dev/null 2>&1
node -e "import('puppeteer-core').then(()=>console.log('PPTR_OK'))"

echo "=== KEYS ==="
node render.mjs keys 2>&1 | grep -E "INFO|KEY|FATAL|pageerror" | head -20
ls -la keys/ 2>/dev/null | tail -8

echo "=== STATS (YMAX per frame) ==="
for f in keys/*.png; do
  Y=$(ffmpeg -hide_banner -i "$f" -vf "signalstats,metadata=print:key=lavfi.signalstats.YMAX" -f null - 2>&1 | grep -o "YMAX=[0-9]*" | head -1)
  echo "$(basename $f) $Y"
done

cd "$W" && rm -f keys.zip && zip -q keys.zip reel2/keys/*.png
echo "=== S5_DONE ==="
# task-id: 1796739420699221708
