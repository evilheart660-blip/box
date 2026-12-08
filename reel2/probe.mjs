import puppeteer from 'puppeteer-core';
import fs from 'fs';

const CHROME = process.env.CHROME_BIN || '/usr/bin/chromium';
const b = await puppeteer.launch({
  executablePath: CHROME, headless: 'new',
  args: ['--no-sandbox','--disable-dev-shm-usage','--force-color-profile=srgb','--font-render-hinting=none','--hide-scrollbars']
});
const p = await b.newPage();
await p.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
await p.goto('file://' + process.cwd() + '/index.html?clean=1', { waitUntil: 'load' });
await p.waitForFunction('window.__ready===true', { timeout: 60000 });

async function probe(t) {
  const r = await p.evaluate(tt => {
    try { window.seek(tt); } catch (e) { return { err: String(e && e.stack || e) }; }
    const s5 = document.querySelector('.s5');
    const s1 = document.querySelector('.s1');
    const cs5 = s5 ? getComputedStyle(s5) : null;
    const cs1 = s1 ? getComputedStyle(s1) : null;
    const rc = s5 ? s5.getBoundingClientRect() : null;
    return {
      t: tt,
      s5_tr: cs5 ? cs5.transform : 'NO_S5',
      s5_op: cs5 ? cs5.opacity : '?',
      s5_rect: rc ? [Math.round(rc.x), Math.round(rc.y), Math.round(rc.width), Math.round(rc.height)] : null,
      s1_tr: cs1 ? cs1.transform : 'NO_S1'
    };
  }, t);
  await new Promise(res => setTimeout(res, 150));
  const f = `p_${t.toFixed(2)}.png`;
  await p.screenshot({ path: f, type: 'png' });
  const sz = fs.existsSync(f) ? fs.statSync(f).size : -1;
  console.log('PROBE', JSON.stringify({ ...r, size: sz }));
  return sz;
}

for (const t of [13.6, 14.5, 15.5, 17.0, 17.6]) await probe(t);
for (const t of [0.2, 1.0, 2.0]) await probe(t);
await b.close();
console.log('PROBE_DONE');
