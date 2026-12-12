// shoot_carousel.mjs — render every carousel slide to a PNG via headless chrome.
// Usage: BASE_URL=http://127.0.0.1:PORT node shoot_carousel.mjs [outdir]
import puppeteer from 'puppeteer-core';
import fs from 'fs';

const OUT = process.argv[2] || 'out/carousel';
fs.mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_BIN,
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--force-device-scale-factor=1'],
});
const page = await browser.newPage();
await page.setViewport({ width: 1080, height: 1350, deviceScaleFactor: 1 });
const base = process.env.BASE_URL;
await page.goto(`${base}/carousel.html`, { waitUntil: 'networkidle0', timeout: 120000 });
await page.waitForFunction('window.__ready === true', { timeout: 120000 });
const n = await page.evaluate('window.__count');
for (let i = 0; i < n; i++) {
  await page.evaluate(`window.showSlide(${i})`);
  await new Promise(r => setTimeout(r, 260));
  const f = `${OUT}/slide_${String(i + 1).padStart(2, '0')}.png`;
  await page.screenshot({ path: f, clip: { x: 0, y: 0, width: 1080, height: 1350 } });
  console.log('SLIDE', f);
}
await browser.close();
console.log('CAROUSEL_DONE', n);
