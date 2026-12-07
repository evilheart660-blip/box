set -uo pipefail
if ! command -v ffmpeg >/dev/null 2>&1; then
  (sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg) >/dev/null 2>&1
fi
command -v ffmpeg >/dev/null || { echo FFMPEG_FAIL; exit 1; }
node -v; export CHROME_BIN=$(which chromium chromium-browser google-chrome 2>/dev/null|head -1)
cd reel && npm i --silent puppeteer-core >/dev/null 2>&1
bash test_deadair.sh 12 2>&1 | tail -8
