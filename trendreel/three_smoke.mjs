// three_smoke.mjs — prove three.js actually renders in this headless chromium
// (software WebGL), then capture a deterministic frame as PNG.
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const CHROME = process.env.CHROME_BIN || '/usr/bin/chromium';
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = 8311;

const HTML = `<!doctype html><html><head><meta charset="utf-8">
<style>html,body{margin:0;background:#0B0A09;}canvas{display:block;}</style>
<script type="importmap">{"imports":{"three":"./vendor/three/three.module.js"}}</script>
</head><body>
<script type="module">
import * as THREE from 'three';
const W=1080,H=1920;
const r=new THREE.WebGLRenderer({antialias:true, alpha:false, preserveDrawingBuffer:true});
r.setPixelRatio(1); r.setSize(W,H); document.body.appendChild(r.domElement);
const sc=new THREE.Scene(); sc.background=new THREE.Color('#0B0A09');
const cam=new THREE.PerspectiveCamera(38, W/H, 0.1, 100);
cam.position.set(0,0,7.2);
// torus knot = unmistakable 3D proof
const geo=new THREE.TorusKnotGeometry(1.5,0.46,220,32);
const mat=new THREE.MeshStandardMaterial({color:0x3ee0c0, roughness:0.22, metalness:0.85});
const mesh=new THREE.Mesh(geo,mat); sc.add(mesh);
sc.add(new THREE.AmbientLight(0xffffff,0.5));
const k=new THREE.DirectionalLight(0xffffff,3.0); k.position.set(4,5,6); sc.add(k);
const rim=new THREE.PointLight(0xff5b2e,40,20); rim.position.set(-5,-3,4); sc.add(rim);
window.__seek=(t)=>{
  mesh.rotation.x=0.4+t*0.9; mesh.rotation.y=t*1.6;
  r.render(sc,cam);
};
window.__seek(0);
window.__gl = (()=>{ const gl=r.getContext(); return {
  vendor: gl.getParameter(gl.VENDOR), renderer: gl.getParameter(gl.RENDERER),
  version: gl.getParameter(gl.VERSION) }; })();
window.__ready=true;
</script></body></html>`;

fs.writeFileSync(path.join(ROOT,'three_smoke.html'), HTML);
const srv = http.createServer((req,res)=>{
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p, (e,d)=>{ if(e){res.writeHead(404);res.end('nf');} else {
    const ext=path.extname(p); const t=ext==='.js'?'text/javascript':ext==='.html'?'text/html':'application/octet-stream';
    res.writeHead(200,{'Content-Type':t}); res.end(d);} });
}).listen(PORT,'127.0.0.1');

const browser = await puppeteer.launch({
  executablePath: CHROME, headless:'new',
  args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=swiftshader',
        '--enable-unsafe-swiftshader','--hide-scrollbars','--force-device-scale-factor=1'],
  defaultViewport:{width:1080,height:1920,deviceScaleFactor:1},
});
const page = await browser.newPage();
page.on('pageerror',e=>console.log('[pageerror]',e.message.slice(0,200)));
page.on('console',m=>{const s=m.text(); if(/three|webgl|THREE|error/i.test(s)) console.log('[console]',s.slice(0,200));});
page.on('requestfailed',r=>console.log('[reqfail]',r.url().split('/').pop(),r.failure()?.errorText));

const t0=Date.now();
await page.goto(`http://127.0.0.1:${PORT}/three_smoke.html`,{waitUntil:'networkidle0',timeout:120000});
try { await page.waitForFunction('window.__ready===true',{timeout:60000}); }
catch { console.log('FATAL __ready timeout'); }
const gl = await page.evaluate(()=>window.__gl||null);
console.log('THREE_GL', JSON.stringify(gl));
console.log('THREE_VERSION', await page.evaluate(async()=>{const m=await import('./vendor/three/three.module.js'); return m.REVISION;}));

fs.mkdirSync(path.join(ROOT,'three_proof'),{recursive:true});
for (const t of [0,0.6,1.2]) {
  await page.evaluate(tt=>window.__seek(tt), t);
  await new Promise(r=>setTimeout(r,60));
  await page.screenshot({path:path.join(ROOT,'three_proof',`f_${t.toFixed(1)}.png`)});
}
console.log('SHOTS', fs.readdirSync(path.join(ROOT,'three_proof')).join(','));
console.log('ELAPSED_MS', Date.now()-t0);
await browser.close(); srv.close();
