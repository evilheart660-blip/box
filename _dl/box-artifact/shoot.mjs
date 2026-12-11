import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const CHROME = process.env.CHROME_BIN;
const out = 'assets';
fs.mkdirSync(out, { recursive: true });
const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new',
  args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--hide-scrollbars',
        '--force-device-scale-factor=2','--disable-lcd-text','--font-render-hinting=none'],
  defaultViewport:{ width:900, height:1400, deviceScaleFactor:2 } });
const p = await b.newPage();
const TARGETS = [
  ['t1_repo',   'https://github.com/Hmzbo/animation-skills'],
  ['t1_tree',   'https://github.com/Hmzbo/animation-skills/tree/main'],
  ['t2_repo',   'https://github.com/mrdoob/three.js'],
  ['t2_tree',   'https://github.com/mrdoob/three.js/tree/dev/src'],
  ['t3_repo',   'https://github.com/greensock/GSAP'],
  ['t3_tree',   'https://github.com/greensock/GSAP/tree/master/src'],
];
for (const [name, url] of TARGETS) {
  try {
    await p.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });
    await new Promise(r=>setTimeout(r,1800));
    await p.evaluate(()=>{ const a=document.querySelector('.cookie-consent, [data-testid="cookie-banner"]'); if(a)a.remove(); });
    await p.screenshot({ path: `${out}/${name}.png` });
    console.log('OK', name, fs.statSync(`${out}/${name}.png`).size);
  } catch(e) { console.log('ERR', name, e.message.slice(0,80)); }
}
// README pane for t1 (the actual skill list we talk about)
try {
  await p.goto('https://github.com/Hmzbo/animation-skills', { waitUntil:'networkidle2', timeout:60000 });
  await new Promise(r=>setTimeout(r,1500));
  const el = await p.$('article.markdown-body');
  if (el) { await el.screenshot({ path: `${out}/t1_readme.png` }); console.log('OK t1_readme', fs.statSync(`${out}/t1_readme.png`).size); }
} catch(e){ console.log('ERR readme', e.message.slice(0,60)); }
await b.close();
console.log('SHOTS_DONE');
