// render.mjs — deterministic frame export from index.html via CDP
// usage: node render.mjs <mode> [args]
//   node render.mjs keys              -> keyframe stills at KEY_T
//   node render.mjs full [fps] [out]  -> every frame
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import path from 'node:path';

const CHROME = process.env.CHROME_BIN || '/usr/bin/chromium';
const FPS = parseInt(process.argv[3] || '30', 10);
const OUT = process.argv[4] || 'frames';
const mode = process.argv[2] || 'keys';

const url = 'file://' + path.resolve('index.html') + '?clean=1';

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox','--disable-gpu','--disable-dev-shm-usage',
         '--hide-scrollbars','--force-device-scale-factor=1',
         '--font-render-hinting=none','--disable-lcd-text'],
  defaultViewport: { width: 1080, height: 1920, deviceScaleFactor: 1 },
});
const page = await browser.newPage();
page.on('pageerror', e => console.log('[pageerror]', e.message));

await page.goto(url, { waitUntil: 'networkidle0', timeout: 90000 });

// HARD font gate — without this every Devanagari glyph renders as tofu
await page.evaluate(() => document.fonts.ready);
const fontOK = await page.evaluate(() => ({
  deva: document.fonts.check('700 100px "NotoDeva"'),
  inter: document.fonts.check('700 100px "Inter"'),
  loaded: [...document.fonts].map(f => `${f.family}:${f.status}`),
}));
console.log('FONTS', JSON.stringify(fontOK));
if (!fontOK.deva) {
  console.log('FATAL Devanagari font not loaded — text would render as tofu boxes');
  await browser.close();
  process.exit(1);
}

try {
  await page.waitForFunction('window.__ready === true', { timeout: 45000 });
} catch (e) { console.log('[warn] __ready timeout'); }

const info = await page.evaluate(() => ({
  fonts: document.fonts.status,
  hasSeek: typeof window.seek === 'function',
  dur: window.__duration,
  heads: Array.from(document.querySelectorAll('.head')).map(e => getComputedStyle(e).fontSize),
  manropeOK: document.fonts.check('500 100px "Inter"'),
  wmBox: (()=>{const w=document.getElementById('wmText'); if(!w) return null; const r=w.getBoundingClientRect(); return [Math.round(r.width),Math.round(r.height)];})(),
  wmFont: (()=>{const w=document.getElementById('wmLetters'); return w?getComputedStyle(w).fontFamily:null;})(),
  panelBox: (()=>{const p=document.getElementById('panel'); if(!p) return null; const r=p.getBoundingClientRect(); return [Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)];})(),
  h1Box: (()=>{const w=document.getElementById('h1'); if(!w) return null; const r=w.getBoundingClientRect(); return [Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)];})(),
}));
console.log('INFO', JSON.stringify(info));
if (!info.hasSeek) { console.log('FATAL no seek()'); await browser.close(); process.exit(1); }
const DUR = info.dur;

async function shot(t, file) {
  await page.evaluate(tt => window.seek(tt), t);
  await new Promise(r => setTimeout(r, 40));
  await page.screenshot({ path: file, type: 'png' });
}

if (mode === 'keys') {
  const KEY_T = [2.4, 5.4, 8.6, 11.0, 13.4, 15.72, 16.05, 17.2, 19.0, 21.2, 23.6, 25.0, 27.8, 30.9, 33.4];
  const dir = 'keys'; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  for (const t of KEY_T) {
    const f = path.join(dir, `k_${t.toFixed(1).padStart(4,'0')}.png`);
    await shot(t, f);
    console.log('KEY', t, fs.statSync(f).size);
  }
} else {
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  const total = Math.round(DUR * FPS);
  const t0 = Date.now();
  for (let i = 0; i < total; i++) {
    await shot(i / FPS, path.join(OUT, `f_${String(i).padStart(5,'0')}.png`));
    if (i % 120 === 0) {
      const el = (Date.now() - t0) / 1000;
      console.log(`frame ${i}/${total} ${el.toFixed(0)}s eta ${((total-i)*(el/(i+1))).toFixed(0)}s`);
    }
  }
  console.log('FRAMES_DONE', total);
}
await browser.close();
