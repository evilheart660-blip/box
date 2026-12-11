#!/usr/bin/env bash
# Find why @font-face never loads, and test the ArrayBuffer/FontFace escape hatch.
set -uo pipefail
[ -d trendreel ] || { echo "FATAL no trendreel"; exit 1; }

echo "== puppeteer install at repo root =="
npm i --no-audit --no-fund puppeteer-core@23 2>&1 | tail -3
echo "PPTR=$(node -e "console.log(require('puppeteer-core/package.json').version)" 2>/dev/null || echo FAIL)"

cd trendreel || exit 1
python3 wire_fonts.py 2>&1 | tail -3

PORT=8241
python3 -m http.server $PORT --bind 127.0.0.1 >/tmp/srv.log 2>&1 &
SRV=$!
sleep 2
CHROME=$(command -v chromium-browser || command -v chromium || true)
echo "CHROME=$CHROME"

CHROME_BIN="$CHROME" BASE="http://127.0.0.1:$PORT" node --input-type=module - 2>&1 <<'JS'
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath: process.env.CHROME_BIN, headless:'new',
  args:['--no-sandbox','--disable-dev-shm-usage','--font-render-hinting=none']});
const p = await b.newPage();
p.on('requestfailed', r => console.log('REQFAIL ' + r.url().slice(-55) + ' :: ' + (r.failure()?.errorText)));
p.on('response', r => {
  const u = r.url();
  if (r.status() >= 400) console.log('HTTP' + r.status() + ' ' + u);
  else if (/woff2|\.css/.test(u)) console.log('OK200 ' + u.split('/').slice(-2).join('/') + ' ct=' + r.headers()['content-type']);
});
try { await p.goto(process.env.BASE + '/t1.html', {waitUntil:'networkidle0', timeout:60000}); }
catch(e) { console.log('GOTO_ERR ' + e.message); }
try { await p.evaluate(() => document.fonts.ready); } catch(e) { console.log('READY_ERR ' + e.message); }

// ---- A: what CSS produced? ----
const sheets = await p.evaluate(() => [...document.styleSheets].map(s => {
  let rules = [] ; try { rules = [...s.cssRules].map(r => r.cssText.slice(0,120)); } catch(e) { rules = ['BLOCKED']; }
  return { href: (s.href||'inline').split('/').pop(), rules };
}));
for (const s of sheets) for (const r of s.rules) console.log('RULE ' + s.href + ' | ' + r);

// ---- B: CSS faces ----
const faces = await p.evaluate(async () => {
  const out = [];
  for (const f of document.fonts) {
    let s = f.status, err = '';
    try { await f.load(); s = f.status; } catch(e) { err = e.name + ':' + e.message; }
    out.push(f.family + ' ' + f.weight + ' -> ' + s + (err ? ' ERR ' + err : ''));
  }
  return out;
});
for (const f of faces) console.log('FACE ' + f);

// ---- C: raw fetch + ArrayBuffer FontFace (bypasses CSS url resolution) ----
const bufTest = await p.evaluate(async (base) => {
  const log = {};
  try {
    const r = await fetch(base + '/fonts/fs/inter-latin-900-normal.woff2');
    log.status = r.status; log.ct = r.headers.get('content-type');
    const buf = await r.arrayBuffer();
    log.bytes = buf.byteLength;
    log.sig = [...new Uint8Array(buf).slice(0,4)].map(c=>String.fromCharCode(c)).join('');
    const ff = new FontFace('BufTest', buf, {weight:'900', style:'normal'});
    document.fonts.add(ff);
    await ff.load();
    log.faceStatus = ff.status;
    const cv = document.createElement('canvas').getContext('2d');
    cv.font = '900 100px "__absent_zz__"'; const a = cv.measureText('Hermes 0123').width;
    cv.font = '900 100px BufTest, "__absent_zz__"'; const c2 = cv.measureText('Hermes 0123').width;
    log.metrics = { base: a, withBuf: c2, changed: Math.abs(a - c2) > 0.01 };
  } catch(e) { log.err = e.name + ':' + e.message; }
  return log;
}, process.env.BASE);
console.log('BUFTEST ' + JSON.stringify(bufTest));

await b.close();
JS

kill $SRV 2>/dev/null || true
echo DONE_DIAG3
# task-id: 1797011624094393919
