// render_trend.mjs — renders one trend from timeline.json via deterministic seek()
// usage: node render_trend.mjs <t1|t2|t3> <keys|full> [fps] [outdir]
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import path from 'node:path';

const TREND = process.argv[2] || 't1';
const mode  = process.argv[3] || 'keys';
const FPS   = parseInt(process.argv[4] || '30', 10);
const OUT   = process.argv[5] || `frames_${TREND}`;
const CHROME = process.env.CHROME_BIN || '/usr/bin/chromium';

const meta = JSON.parse(fs.readFileSync('timeline.json','utf8'))[TREND];
if (!meta) { console.log('FATAL no trend', TREND); process.exit(1); }
const DUR = meta.total;

const BASE = process.env.BASE_URL || '';
const url = BASE ? `${BASE}/${TREND}.html` : 'file://' + path.resolve(`${TREND}.html`);
const browser = await puppeteer.launch({
  executablePath: CHROME, headless: 'new',
// NOTE: never pass boolean Chromium switches as `--flag=false` — Chromium only
// checks presence, so `--disable-remote-fonts=false` *disables* remote fonts and
// every @font-face dies with `A network error occurred` + zero woff2 requests.
  args: ['--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--hide-scrollbars',
         '--force-device-scale-factor=1','--font-render-hinting=none','--disable-lcd-text'],
  defaultViewport: { width: 1080, height: 1920, deviceScaleFactor: 1 },
});
const page = await browser.newPage();
const errors = [];
page.on('pageerror', e => { errors.push(e.message); console.log('[pageerror]', e.message); });
page.on('console', m => {
  const txt = m.text();
  console.log('[console:'+m.type()+']', txt.slice(0,300));
  if (m.type()==='error') errors.push(txt);
});
page.on('requestfailed', r => console.log('[reqfail]', r.url().slice(-70), r.failure()?.errorText));
page.on('response', r => {
  const u = r.url();
  if (/\.(woff2|js|json|css)$/.test(u)) console.log('[resp]', r.status(), u.split('/').slice(-2).join('/'));
});

await page.goto(url, { waitUntil:'networkidle0', timeout:120000 });
await page.evaluate(() => document.fonts.ready);

// Font health gate. document.fonts.check() lies in both directions, and
// measuring against a *named* fallback proves nothing (an unknown family
// silently measures the default). What actually matters:
//   1. the @font-face entries exist and are status 'loaded'
//   2. a webfont actually rendered text (fonts.size / real glyph metrics)
const fontOK = await page.evaluate(async () => {
  const faces = [...document.fonts].map(f => ({
    family: f.family, weight: f.weight, status: f.status,
  }));
  const loaded = faces.filter(f => f.status === 'loaded').length;
  const errored = faces.filter(f => f.status === 'error').length;

  // measure the SAME string with a family we know is absent vs Inter
  const cv = document.createElement('canvas').getContext('2d');
  const sample = 'Hermes Agent 0123';
  cv.font = '700 100px "__no_such_family_xyz__"';
  const baseline = cv.measureText(sample).width;
  cv.font = '700 100px "Inter", "__no_such_family_xyz__"';
  const withInter = cv.measureText(sample).width;

  // Devanagari: if NotoDeva loaded, the string has real advances
  const dv = document.createElement('canvas').getContext('2d');
  dv.font = '700 100px "NotoDeva", "__no_such_family_xyz__"';
  const devaWidth = dv.measureText('मेरा एजेंट').width;

  // best evidence: webfont requests that actually returned 200
  const perf = performance.getEntriesByType('resource')
    .filter(e => /woff2?$/.test(e.name.split('?')[0]))
    .map(e => ({ file: e.name.split('/').pop(), size: e.transferSize }));

  return {
    faces, loaded, errored, baseline, withInter, devaWidth, perf,
    interChanged: Math.abs(baseline - withInter) > 0.01,
    computed: getComputedStyle(document.body).fontFamily,
  };
});
console.log('FONTS', JSON.stringify(fontOK));

if (fontOK.loaded === 0) {
  console.log('FATAL no @font-face reached status=loaded');
  await browser.close(); process.exit(1);
}
if (!fontOK.interChanged) {
  console.log('FATAL Inter did not change glyph metrics — real font not in use');
  await browser.close(); process.exit(1);
}
console.log('FONT_GATE_PASS', 'loaded=' + fontOK.loaded, 'errored=' + fontOK.errored);

try { await page.waitForFunction('window.__ready===true',{timeout:60000}); }
catch { console.log('[warn] __ready timeout'); }

const info = await page.evaluate(() => ({
  hasSeek: typeof window.seek === 'function',
  dur: window.__duration,
  scenes: window.__sceneNames,
  imgs: [...document.images].map(i=>({s:i.src.split('/').pop(), ok:i.complete&&i.naturalWidth>0, w:i.naturalWidth})),
}));
console.log('INFO', JSON.stringify(info));
if (!info.hasSeek) { console.log('FATAL no seek()'); await browser.close(); process.exit(1); }

const badImg = (info.imgs||[]).filter(i=>!i.ok);
if (badImg.length) console.log('IMG_FAIL', JSON.stringify(badImg));

async function shot(t, file){
  await page.evaluate(tt => window.seek(tt), t);
  await new Promise(r=>setTimeout(r,45));
  const ext = path.extname(file).toLowerCase();
  if (ext==='.jpg'||ext==='.jpeg') await page.screenshot({ path:file, type:'jpeg', quality:88 });
  else await page.screenshot({ path:file, type:'png' });
}

if (mode === 'keys') {
  const dir=OUT; fs.rmSync(dir,{recursive:true,force:true}); fs.mkdirSync(dir,{recursive:true});
  const sc = meta.scenes;
  for (const s of sc) {
    // sample 3 points per scene: start+15%, middle, end-8%
    const t0=s.start, d=s.end-s.start;
    for (const [lbl,tt] of [['a',t0+d*0.18],['b',t0+d*0.55],['c',t0+d*0.90]]) {
      const f=path.join(dir,`${String(s.i ?? s.idx).padStart(2,'0')}_${s.concept.slice(0,12)}_${lbl}_t${tt.toFixed(2)}.jpg`);
      await shot(tt,f);
      console.log('KEY',s.idx,s.concept,lbl,tt.toFixed(2),fs.statSync(f).size);
    }
  }
  console.log('KEYS_DONE', sc.length*3);
} else {
  fs.rmSync(OUT,{recursive:true,force:true}); fs.mkdirSync(OUT,{recursive:true});
  const total=Math.round(DUR*FPS), t0=Date.now();
  for (let i=0;i<total;i++){
    await shot(i/FPS, path.join(OUT,`f_${String(i).padStart(5,'0')}.png`));
    if (i%60===0) console.log('FR',i,'/',total,((Date.now()-t0)/1000).toFixed(0)+'s');
  }
  console.log('FRAMES_DONE',total,'in',((Date.now()-t0)/1000).toFixed(1)+'s');
}
const sceneErrs = await page.evaluate(()=>window.__errs||{});
const errmap = Object.keys(sceneErrs);
console.log('SCENE_ERRS', JSON.stringify(sceneErrs).slice(0,1200));
console.log('SCENE_ERR_COUNT', errmap.length);
if (errmap.length) console.log('FATAL scenes threw: '+errmap.join(','));
if (errors.length) console.log('PAGE_ERRORS',errors.length, JSON.stringify(errors.slice(0,5)));
await browser.close();
if (errmap.length) { console.log('RENDER_FAILED'); process.exit(1); }
console.log('RENDER_OK');
