#!/usr/bin/env bash
# Find the exact URL that 404s and why @font-face never loads.
set -uo pipefail
cd trendreel || { echo "FATAL no trendreel"; exit 1; }

npm i --no-audit --no-fund puppeteer-core@23 >/dev/null 2>&1 || true
echo "PPTR=$(node -e "console.log(require('puppeteer-core/package.json').version)" 2>/dev/null || echo FAIL)"

python3 wire_fonts.py >/dev/null 2>&1
PORT=8241
python3 -m http.server $PORT --bind 127.0.0.1 >/tmp/srv.log 2>&1 &
SRV=$!
sleep 2

CHROME=$(command -v chromium-browser || command -v chromium || command -v google-chrome || true)
echo "CHROME=$CHROME"
"$CHROME" --version 2>&1 | head -1

CHROME_BIN="$CHROME" BASE="http://127.0.0.1:$PORT" node --input-type=module - <<'JS' 2>&1
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath: process.env.CHROME_BIN, headless:'new',
  args:['--no-sandbox','--disable-dev-shm-usage','--font-render-hinting=none']});
const p = await b.newPage();
p.on('console', m => { const t=m.text(); if(/font|woff|404/i.test(t)) console.log('CONSOLE', t.slice(0,200)); });
p.on('pageerror', e => console.log('PAGEERR', e.message));
p.on('requestfailed', r => console.log('REQFAIL', r.url().slice(-60), r.failure()?.errorText));
p.on('response', r => {
  const u = r.url();
  if (r.status() >= 400) console.log('HTTP' + r.status(), u);
  else if (/woff2|fs\.css/.test(u)) console.log('OK200', u.split('/').slice(-2).join('/'), r.headers()['content-type']);
});
try {
  await p.goto(process.env.BASE + '/t1.html', {waitUntil:'networkidle0', timeout:60000});
} catch(e) { console.log('GOTO_ERR', e.message); }
try { await p.evaluate(() => document.fonts.ready); } catch(e) { console.log('READY_ERR', e.message); }

const st = await p.evaluate(async () => {
  const rows = [];
  for (const f of document.fonts) {
    let s = f.status, err = '';
    try { await f.load(); s = f.status; } catch(e) { err = e.name + ':' + e.message; }
    rows.push({ fam: f.family, w: f.weight, s, err });
  }
  const cv = document.createElement('canvas').getContext('2d');
  cv.font = '700 100px "__absent_zz__"'; const base = cv.measureText('Hermes 0123').width;
  cv.font = '700 100px Inter, "__absent_zz__"'; const inter = cv.measureText('Hermes 0123').width;
  const sheets = [...document.styleSheets].map(s => {
    let n = -1; try { n = s.cssRules.length; } catch(e) { n = -1; }
    return { href: (s.href||'inline').split('/').pop(), rules: n };
  });
  return { rows, base, inter, sheets, fam: getComputedStyle(document.body).fontFamily };
});
console.log('SHEETS ' + JSON.stringify(st.sheets));
console.log('METRICS base=' + st.base + ' inter=' + st.inter + ' changed=' + (Math.abs(st.base-st.inter)>0.01));
console.log('BODYFONT ' + st.fam);
for (const r of st.rows) console.log('FACE ' + r.fam + ' ' + r.w + ' -> ' + r.s + (r.err ? ' ERR ' + r.err : ''));

// direct fetch test from inside the page (bypasses CSS entirely)
const f = await p.evaluate(async (base) => {
  try {
    const r = await fetch(base + '/fonts/fs/inter-latin-900-normal.woff2');
    const buf = await r.arrayBuffer();
    const head = [...new Uint8Array(buf).slice(0,4)].map(c=>String.fromCharCode(c)).join('');
    return { status: r.status, ct: r.headers.get('content-type'), bytes: buf.byteLength, sig: head };
  } catch(e) { return { err: e.name + ':' + e.message }; }
}, process.env.BASE);
console.log('FETCH ' + JSON.stringify(f));
await b.close();
JS

kill $SRV 2>/dev/null || true
echo DONE_DIAG2
# task-id: 1797010993211489343
