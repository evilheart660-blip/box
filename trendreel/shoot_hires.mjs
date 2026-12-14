import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const CHROME = process.env.CHROME_BIN;
const out = 'assets';
fs.mkdirSync(out, { recursive: true });
// 1400x2200 at DPR 2 => 2800x4400 pixels. Downscaling to 1080-wide keeps the
// GitHub UI native-crisp instead of upscaling a 780px shot into mush.
const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new',
  args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--hide-scrollbars',
        '--font-render-hinting=none','--force-color-profile=srgb'],
  defaultViewport:{ width:1400, height:2200, deviceScaleFactor:2 } });
const p = await b.newPage();
await p.setUserAgent('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36');

const shotClip = async (name, url, clip) => {
  await p.goto(url, { waitUntil:'networkidle2', timeout:90000 });
  await new Promise(r=>setTimeout(r,2500));
  await p.evaluate(()=>{
    for (const s of ['.cookie-consent','[data-testid="cookie-banner"]','.js-cookie-consent',
                     '.Header-old .js-header-wrapper ~ div','#js-flash-container']) {
      document.querySelectorAll(s).forEach(e=>e.remove());
    }
    window.scrollTo(0,0);
  });
  await new Promise(r=>setTimeout(r,400));
  const opts = { path:`${out}/${name}.png` };
  if (clip) opts.clip = clip;
  await p.screenshot(opts);
  const st = fs.statSync(`${out}/${name}.png`);
  const dim = await p.evaluate(()=>[window.innerWidth, window.innerHeight]);
  console.log('OK', name, st.size, 'vp', dim.join('x'));
};

// repo page: header + file list, full width, 1400x1600 CSS
await shotClip('repo_top', 'https://github.com/Hmzbo/animation-skills', {x:0,y:0,width:1400,height:1600});
// tree page: the skills folder listing
await shotClip('repo_tree', 'https://github.com/Hmzbo/animation-skills/tree/main/skills', {x:0,y:0,width:1400,height:1600});
// README licence table - element screenshot at native size
await p.goto('https://github.com/Hmzbo/animation-skills', { waitUntil:'networkidle2', timeout:90000 });
await new Promise(r=>setTimeout(r,2500));
const el = await p.$('article.markdown-body');
if (el) {
  await el.screenshot({ path:`${out}/repo_skills_table.png` });
  const box = await el.boundingBox();
  console.log('OK repo_skills_table', fs.statSync(`${out}/repo_skills_table.png`).size, 'box', JSON.stringify(box));
} else { console.log('ERR no readme'); }

await b.close();
console.log('SHOTS_DONE');
