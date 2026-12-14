// render_r1.mjs — deterministic frame render for R1.html
// usage: node render_r1.mjs frames [fps]
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import path from 'node:path';

const MODE = process.argv[2] || 'frames';
const FPS  = parseInt(process.argv[3] || '30', 10);
const OUT  = process.argv[4] || 'frames_r1';
const CHROME = process.env.CHROME_BIN || '/usr/bin/chromium';

const url = 'file://' + path.resolve('R1.html');
const browser = await puppeteer.launch({
  executablePath: CHROME, headless: 'new',
  args: ['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars',
         '--force-device-scale-factor=1','--font-render-hinting=none','--disable-lcd-text',
         '--use-gl=swiftshader','--enable-unsafe-swiftshader',
         '--enable-features=Vulkan','--ignore-gpu-blocklist'],
  defaultViewport: { width:1080, height:1920, deviceScaleFactor:1 },
});
const page = await browser.newPage();
const errors = [];
page.on('pageerror', e => { errors.push(e.message); console.log('[pageerror]', e.message); });
page.on('console', m => {
  const s = m.text();
  if (m.type()==='error') { errors.push(s); console.log('[console:error]', s.slice(0,240)); }
});
page.on('requestfailed', r => console.log('[reqfail]', r.url().split('/').pop(), r.failure()?.errorText));

await page.goto(url, { waitUntil:'networkidle0', timeout:120000 });

// font gate — same standard as render_trend.mjs
const fontOK = await page.evaluate(async () => {
  await document.fonts.ready;
  const faces = [...document.fonts].map(f=>({family:f.family,status:f.status}));
  const loaded = faces.filter(f=>f.status==='loaded').length;
  const errored = faces.filter(f=>f.status==='error').length;
  const cv = document.createElement('canvas').getContext('2d');
  const s = 'Hermes Agent 0123';
  cv.font = '900 100px "__nope_xyz__"'; const base = cv.measureText(s).width;
  cv.font = '900 100px "Inter","__nope_xyz__"'; const withInter = cv.measureText(s).width;
  return { loaded, errored, base, withInter, changed: Math.abs(base-withInter)>0.01,
           computed: getComputedStyle(document.body).fontFamily };
});
console.log('FONTS', JSON.stringify(fontOK));
if (fontOK.loaded === 0) { console.log('FATAL no font loaded'); await browser.close(); process.exit(1); }
if (!fontOK.changed)     { console.log('FATAL Inter not in use'); await browser.close(); process.exit(1); }
console.log('FONT_GATE_PASS loaded=' + fontOK.loaded + ' errored=' + fontOK.errored);

try { await page.waitForFunction('window.__ready===true', {timeout:90000}); }
catch { console.log('[warn] __ready timeout'); }

const info = await page.evaluate(()=>({
  hasSeek: typeof window.seek==='function',
  dur: window.__duration,
  scenes: window.__sceneNames,
  gl: (()=>{ try{
    const c=document.getElementById('webgl');
    const g=c.getContext('webgl2')||c.getContext('webgl');
    if(!g) return 'NO_GL';
    const e=g.getExtension('WEBGL_debug_renderer_info');
    return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'GL_OK';
  }catch(e){ return 'ERR '+e.message } })(),
  imgs: [...document.images].map(i=>({s:i.src.split('/').pop(), ok:i.complete&&i.naturalWidth>0, w:i.naturalWidth})),
}));
console.log('INFO', JSON.stringify(info));
if (!info.hasSeek) { console.log('FATAL no seek'); await browser.close(); process.exit(1); }
const badImg = (info.imgs||[]).filter(i=>!i.ok);
if (badImg.length) console.log('IMG_FAIL', JSON.stringify(badImg));

const DUR = info.dur;
fs.rmSync(OUT, {recursive:true, force:true}); fs.mkdirSync(OUT, {recursive:true});

async function shot(t, file){
  await page.evaluate(tt => window.seek(tt), t);
  await new Promise(r=>setTimeout(r,50));
  await page.screenshot({ path:file, type:'png' });
}

if (MODE === 'keys') {
  const sc = await page.evaluate(()=>window.__sceneNames.map((id,i)=>{
    // recompute starts from the DOM-independent list is not possible; sample by name
    return id;
  }));
  let i=0;
  for (const s of sc){
    for (const f of [0.2,0.55,0.9]){
      const tt = await page.evaluate((id,frac)=>{
        // ask the page which scene owns a time by bisecting total
        return null;
      }, s, f);
    }
    i++;
  }
  console.log('use frames mode');
} else {
  const total = Math.round(DUR*FPS);
  const t0 = Date.now();
  for (let i=0;i<total;i++){
    await shot(i/FPS, path.join(OUT, `f_${String(i).padStart(5,'0')}.png`));
    if (i%60===0) console.log('FR', i, '/', total, ((Date.now()-t0)/1000).toFixed(0)+'s');
  }
  console.log('FRAMES_DONE', total, 'in', ((Date.now()-t0)/1000).toFixed(1)+'s');
}

const sceneErrs = await page.evaluate(()=>window.__errs||{});
const keys = Object.keys(sceneErrs);
console.log('SCENE_ERR_COUNT', keys.length, JSON.stringify(sceneErrs).slice(0,600));
if (errors.length) console.log('PAGE_ERRORS', errors.length, JSON.stringify(errors.slice(0,4)));
await browser.close();
if (keys.length) { console.log('RENDER_FAILED'); process.exit(1); }
console.log('RENDER_OK');
