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
try {
  await page.waitForFunction('window.__ready === true', { timeout: 45000 });
} catch (e) { console.log('[warn] __ready timeout'); }

const info = await page.evaluate(() => ({
  fonts: document.fonts.status,
  hasSeek: typeof window.seek === 'function',
  dur: window.__duration,
  sections: document.querySelectorAll('section, .scene').length,
  heroSizes: Array.from(document.querySelectorAll('.hero')).map(e => getComputedStyle(e).fontSize),
  serifOK: document.fonts.check('400 100px "Instrument Serif"'),
  archivoOK: document.fonts.check('500 40px "Archivo"'),
  wmBox: (()=>{const w=document.getElementById('wmText'); if(!w) return null; const r=w.getBoundingClientRect(); return [Math.round(r.width),Math.round(r.height)];})(),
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
  const KEY_T = [2.2, 3.9, 5.2, 8.4, 12.0, 14.6, 15.72, 16.05, 16.9, 18.4, 20.6, 22.4, 24.6, 27.6, 30.9, 33.2];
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
