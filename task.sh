#!/usr/bin/env bash
# task_insta2.sh - try public access paths for the 3 creators
set -uo pipefail
OUT="$PWD/out/insta2"; mkdir -p "$OUT"
LOG="$OUT/log.txt"; : > "$LOG"
log(){ echo "$@" | tee -a "$LOG"; }

python3 -m venv venv-y 2>/dev/null || true
V="$PWD/venv-y/bin"
$V/pip install -q --upgrade pip 2>&1 | tail -1
$V/pip install -q yt-dlp 2>&1 | tail -2
Y="$V/yt-dlp"
$Y --version | tee -a "$LOG"

for U in harshsharma_ai aiwithdivyam aikathekedaar; do
  log "===== @$U profile ====="
  $Y --no-warnings --playlist-end 12 --print "%(id)s | %(title).80s | %(duration)s s" \
     --skip-download "https://www.instagram.com/$U/" 2>&1 | tail -15 | tee -a "$LOG"
done

log "===== embed page probe ====="
for U in harshsharma_ai aiwithdivyam aikathekedaar; do
  log "--- embed $U ---"
  curl -sL -A "Mozilla/5.0 (Linux; Android 12) AppleWebKit/537.36 Chrome/120 Mobile" \
    "https://www.instagram.com/$U/embed/" -o "$OUT/$U.embed.html"
  wc -c "$OUT/$U.embed.html" | tee -a "$LOG"
  grep -o 'shortcode[^,]*' "$OUT/$U.embed.html" | head -3 | tee -a "$LOG"
done

echo INSTA2_DONE
# task-id: 1797421230973789060
