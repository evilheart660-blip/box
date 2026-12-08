set -uo pipefail
W="${BOX_ROOT:-$GITHUB_WORKSPACE/work}"
cd "$W/reel2" || { echo FATAL_NO_REEL2; exit 9; }
[ -f index.html ] || { echo FATAL_NO_INDEX; exit 9; }

echo "=== T0 ==="; date -u +%H:%M:%S
python3 keyt.py 13.4,14.6,16.0,17.5
grep -n "const KEY_T" render.mjs

# ffmpeg: check only, never block on apt
if ! command -v ffmpeg >/dev/null; then
  echo "NO_FFMPEG_TRYING_APT"
  timeout 120 sudo apt-get install -y -qq ffmpeg >/dev/null 2>&1 || true
fi
command -v ffmpeg >/dev/null && echo "FFMPEG=$(command -v ffmpeg)" || echo "FFMPEG=absent(prod-ok)"
echo "=== T1 ==="; date -u +%H:%M:%S

CH=$(command -v chromium || command -v chromium-browser || command -v google-chrome-stable || command -v google-chrome || true)
echo "CHROME=$CH"
[ -n "$CH" ] || { echo NO_CHROME; exit 2; }
export CHROME_BIN="$CH"
echo "=== T2 ==="; date -u +%H:%M:%S

# puppeteer-core: prefer cached, cap the install
if node -e "import('puppeteer-core').then(()=>process.exit(0)).catch(()=>process.exit(1))" 2>/dev/null; then
  echo PPTR_CACHED
else
  echo PPTR_INSTALL
  timeout 180 npm i -q --no-audit --no-fund puppeteer-core@23 >/dev/null 2>&1 \
    || timeout 180 npm i --no-audit --no-fund puppeteer-core >/dev/null 2>&1 || true
fi
node -e "import('puppeteer-core').then(()=>console.log('PPTR_OK')).catch(e=>{console.log('PPTR_FAIL');process.exit(1)})" || { echo PPTR_FAIL; exit 3; }
echo "=== T3 ==="; date -u +%H:%M:%S

echo "=== KEYS ==="
timeout 300 node render.mjs keys 2>&1 | grep -E "INFO|KEY|FATAL|pageerror" | head -20
ls keys/*.png 2>/dev/null | wc -l
echo "=== T4 ==="; date -u +%H:%M:%S

for f in keys/*.png; do
  [ -f "$f" ] || continue
  Y=$(ffmpeg -hide_banner -loglevel error -i "$f" -vf "signalstats,metadata=print:key=lavfi.signalstats.YMAX" -f null - 2>&1 | grep -o "YMAX=[0-9]*" | head -1)
  echo "$(basename $f) $Y"
done

cd "$W" && rm -f keys.zip && zip -q keys.zip reel2/keys/*.png && ls -la keys.zip
echo "=== S5_DONE ==="
# task-id: 1796741232070878097
