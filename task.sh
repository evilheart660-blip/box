#!/usr/bin/env bash
# Diagnose why @font-face never reaches status=loaded.
set -uo pipefail
cd trendreel || { echo "FATAL no trendreel"; exit 1; }

echo "== python mimetypes =="
python3 - <<'PY'
import mimetypes
for ext in ('.woff2','.woff','.css'):
    print(ext, mimetypes.guess_type('a'+ext))
PY

echo "== wire_fonts =="
python3 wire_fonts.py 2>&1 | tail -12

echo "== fs.css =="
cat fonts/fs.css
echo "== ls fonts/fs =="
ls -l fonts/fs/ | head -12

echo "== serve + curl =="
PORT=8231
python3 -m http.server $PORT --bind 127.0.0.1 >/tmp/srv.log 2>&1 &
SRV=$!
sleep 2
echo "-- fs.css status --"
curl -s -o /dev/null -w "%{http_code} %{content_type} %{size_download}\n" "http://127.0.0.1:$PORT/fonts/fs.css"
echo "-- each woff2 --"
for f in fonts/fs/*.woff2; do
  b=$(basename "$f")
  printf "%-58s " "$b"
  curl -s -o /dev/null -w "%{http_code} %{content_type} %{size_download}\n" "http://127.0.0.1:$PORT/fonts/fs/$b"
done
echo "-- t1.html link tag --"
grep -n "fs.css" t1.html
kill $SRV 2>/dev/null || true

echo "== headless font check =="
export BASE_URL="http://127.0.0.1:8232"
python3 -m http.server 8232 --bind 127.0.0.1 >/tmp/srv2.log 2>&1 &
SRV2=$!
sleep 2
CHROME=$(command -v chromium-browser || command -v chromium || command -v google-chrome || true)
echo "CHROME=$CHROME"
if [ -n "$CHROME" ]; then
CHROME_BIN="$CHROME" node --input-type=module - <<'JS'
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath: process.env.CHROME_BIN, headless:'new',
  args:['--no-sandbox','--disable-dev-shm-usage','--font-render-hinting=none']});
const p = await b.newPage();
p.on('requestfailed', r => console.log('REQFAIL', r.url(), r.failure()?.errorText));
p.on('response', r => { const u=r.url(); if(/woff2|fs\.css/.test(u)) console.log('RESP', r.status(), u.split('/').pop()); });
await p.goto(process.env.BASE_URL + '/t1.html', {waitUntil:'networkidle0', timeout:60000});
await p.evaluate(() => document.fonts.ready);
const st = await p.evaluate(async () => {
  const out = [];
  for (const f of document.fonts) {
    let s = f.status;
    try { await f.load(); s = f.status; } catch(e) { s += ':throw:' + e.name; }
    out.push(`${f.family} ${f.weight} -> ${s}`);
  }
  return out;
});
console.log(st.join('\n'));
await b.close();
JS
fi
kill $SRV2 2>/dev/null || true
echo DONE_DIAG
# task-id: 1797010568183495702
