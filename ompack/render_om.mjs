// render_r1.mjs — deterministic frame render for R1.html
// Serves the dir over http://127.0.0.1:<port> because file:// blocks ES module
// imports (three.module.js) → the module never runs → window.seek is undefined.
//
// usage: node render_r1.mjs frames <fps> <outdir> [startFrame] [endFrame]
// Pass a stats.json next to this file to inject real measured numbers into s4:
//   { "frames": 826, "secs": 27.54, "render": 245 }
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';

const MODE  = process.argv[2] || 'frames';
const FPS   = parseInt(process.argv[3] || '30', 10);
const OUT   = process.argv[4] || 'frames_r1';
const FSTART = process.argv[5] ? parseInt(process.argv[5], 10) : 0;
const FEND   = process.argv[6] ? parseInt(process.argv[6], 10) : -1;
const CHROME = process.env.CHROME_BIN || '/usr/bin/chromium';
const ROOTDIR = path.resolve('.');

let STATS = null;
try { STATS = JSON.parse(fs.readFileSync('stats.json', 'utf8')); console.log('STATS', JSON.stringify(STATS)); }
catch { console.log('STATS none'); }

const MIME = { '.html':'text/html', '.js':'text/javascript', '.mjs':'text/javascript',
  '.css':'text/css', '.png':'image/png', '.jpg':'image/jpeg', '.json':'application/json',
  '.woff2':'font/woff2', '.mp3':'audio/mpeg', '.mp4':'video/mp4' };

const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]);
  const fp = path.join(ROOTDIR, rel === '/' ? 'index.html' : rel);
  if (!fp.startsWith(ROOTDIR)) { res.writeHead(403); return res.end(); }
  fs.readFile(fp, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('nf'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream' });
    res.end(buf);
  });
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const PORT = server.address().port;
const url = `http://127.0.0.1:${PORT}/index.html`;
console.log('SERVE', url);

const browser = await puppeteer.launch({
  executablePath: CHROME, headless: 'new',
  args: ['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars',
         '--force-device-scale-factor=1','--font-render-hinting=none','--disable-lcd-text',
         '--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],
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
if (!info.hasSeek) { console.log('FATAL no seek'); await browser.close(); server.close(); process.exit(1); }
const badImg = (info.imgs||[]).filter(i=>!i.ok);
if (badImg.length) console.log('IMG_FAIL', JSON.stringify(badImg));

const DUR = info.dur;
const total = Math.round(DUR*FPS);
const from = Math.max(0, FSTART);
const to   = FEND > 0 ? Math.min(total, FEND) : total;

if (STATS) {
  await page.evaluate(s => { window.__stats = s; }, STATS);
  console.log('STATS_INJECTED');
}
if (from === 0) { fs.rmSync(OUT, {recursive:true, force:true}); }
fs.mkdirSync(OUT, {recursive:true});

async function shot(t, file){
  await page.evaluate(tt => window.seek(tt), t);
  await new Promise(r=>setTimeout(r,50));
  await page.screenshot({ path:file, type:'png' });
}

const t0 = Date.now();
for (let i=from;i<to;i++){
  await shot(i/FPS, path.join(OUT, `f_${String(i).padStart(5,'0')}.png`));
  if (i%60===0) console.log('FR', i, '/', to, ((Date.now()-t0)/1000).toFixed(0)+'s');
}
const elapsed = ((Date.now()-t0)/1000);
console.log('FRAMES_DONE', to-from, 'of', total, 'in', elapsed.toFixed(1)+'s');
console.log('RENDER_SECONDS', elapsed.toFixed(1));

const sceneErrs = await page.evaluate(()=>window.__errs||{});
const keys = Object.keys(sceneErrs);
console.log('SCENE_ERR_COUNT', keys.length, JSON.stringify(sceneErrs).slice(0,600));
if (errors.length) console.log('PAGE_ERRORS', errors.length, JSON.stringify(errors.slice(0,4)));
await browser.close();
server.close();
if (keys.length) { console.log('RENDER_FAILED'); process.exit(1); }
console.log('RENDER_OK');
