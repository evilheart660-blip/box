#!/usr/bin/env bash
# task_hf.sh — REAL proof capture for reel 1 (heygen-com/hyperframes).
# 1. install + run the published CLI exactly as the README says (npx hyperframes init/render)
# 2. screenshot the real surfaces (repo page, studio site, docs)
# 3. bundle raw assets + the honest log
set -uo pipefail
echo "== env =="; df -h / | tail -1; node -v 2>/dev/null; python3 -V

# ---- node 22.19+ (README requirement) -------------------------------------
NODE_OK=$(node -e "const v=process.versions.node.split('.').map(Number);console.log(v[0]>22||(v[0]==22&&v[1]>=19)?1:0)" 2>/dev/null || echo 0)
if [ "$NODE_OK" != "1" ]; then
  echo "== installing node 22 =="
  curl -fsSL --retry 3 -o /tmp/n.tar.xz https://nodejs.org/dist/v22.19.0/node-v22.19.0-linux-x64.tar.xz \
    && tar -xJf /tmp/n.tar.xz -C /tmp \
    && export PATH="/tmp/node-v22.19.0-linux-x64/bin:$PATH" \
    && echo "NODE=$(node -v)"
fi
command -v node >/dev/null || { echo "FATAL no node"; exit 1; }
echo "NODE=$(node -v) NPM=$(npm -v)"

# ---- ffmpeg ---------------------------------------------------------------
if ! command -v ffmpeg >/dev/null 2>&1; then
  { sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg; } 2>&1 | tail -2 || true
fi
if ! command -v ffmpeg >/dev/null 2>&1; then
  mkdir -p .ffbin && curl -fsSL --retry 3 -o /tmp/ff.tar.xz https://johnvansickle.com/ffmpeg/releases/ffmpeg-release-amd64-static.tar.xz \
    && tar -xJf /tmp/ff.tar.xz -C /tmp \
    && cp /tmp/ffmpeg-*-amd64-static/{ffmpeg,ffprobe} .ffbin/ && chmod +x .ffbin/* && export PATH="$PWD/.ffbin:$PATH"
fi
echo "FFMPEG=$(command -v ffmpeg) $(ffmpeg -version 2>/dev/null | head -1)"

CHROME=$(command -v chromium-browser || command -v chromium || command -v google-chrome || true)
echo "CHROME=$CHROME"
export PUPPETEER_SKIP_DOWNLOAD=1
[ -n "$CHROME" ] && export CHROME_BIN="$CHROME"

mkdir -p out/assets
npm i --no-audit --no-fund puppeteer-core@23 >/dev/null 2>&1
echo "PPTR=$(node -e "console.log(require('puppeteer-core/package.json').version)" 2>/dev/null || echo FAIL)"

# ---- 1. the published CLI, exactly as the README says ---------------------
LOG=out/assets/cli.log
: > "$LOG"
{
  echo "## npx hyperframes --version"
  npx --yes hyperframes@latest --version 2>&1 | tail -5
  echo
  echo "## npx hyperframes init reelproof --yes"
  npx --yes hyperframes@latest init reelproof --yes 2>&1 | tail -40
  echo
  echo "## tree"
  find reelproof -maxdepth 2 -type f 2>/dev/null | head -40
  echo
  echo "## npx hyperframes render"
  ( cd reelproof && timeout 600 npx --yes hyperframes@latest render 2>&1 | tail -60 )
  echo
  echo "## output files"
  ls -lh reelproof/out 2>/dev/null || ls -lh reelproof 2>/dev/null
  find reelproof -name '*.mp4' -o -name '*.webm' 2>/dev/null | head
} >> "$LOG" 2>&1
echo "CLI_LOG_BYTES=$(stat -c%s "$LOG")"
grep -iE "error|fatal|not found" "$LOG" | head -10
# collect whatever video came out
find reelproof -size +100k \( -name '*.mp4' -o -name '*.webm' \) -exec cp -v {} out/assets/ \; 2>/dev/null
for f in out/assets/*.mp4 out/assets/*.webm; do
  [ -f "$f" ] && { echo "VIDEO=$f"; ffprobe -v error -show_entries stream=width,height,codec_name -show_entries format=duration,size -of default=nw=1 "$f"; }
done 2>/dev/null

# ---- 2. real surfaces ----------------------------------------------------
cat > shoot.mjs <<'JS'
import puppeteer from 'puppeteer-core';
const EXE = process.env.CHROME_BIN;
const shots = [
  ['github', 'https://github.com/heygen-com/hyperframes'],
  ['studio', 'https://hyperframes.studio'],
  ['docs',   'https://hyperframes.heygen.com/examples'],
];
const b = await puppeteer.launch({executablePath: EXE, headless: 'new',
  args:['--no-sandbox','--disable-dev-shm-usage','--font-render-hinting=none','--force-color-profile=srgb']});
for (const [name, url] of shots) {
  const p = await b.newPage();
  await p.setViewport({width:1400, height:2200, deviceScaleFactor:1});
  try {
    await p.goto(url, {waitUntil:'networkidle2', timeout:60000});
    await new Promise(r=>setTimeout(r,3500));
    // dismiss cookie banners if they exist
    await p.evaluate(()=>{ for (const s of ['button[aria-label*="ccept"]','button[aria-label*="gree"]','[data-testid*="cookie"] button']) { const e=document.querySelector(s); if(e) e.click(); } });
    await new Promise(r=>setTimeout(r,1200));
    const path = `out/assets/shot_${name}.png`;
    await p.screenshot({path});
    const t = await p.title();
    console.log('SHOT', name, path, JSON.stringify(t).slice(0,120));
  } catch(e){ console.log('SHOT_FAIL', name, String(e).slice(0,200)); }
  await p.close();
}
await b.close();
JS
node shoot.mjs 2>&1 | tail -12
echo "ASSETS:"; ls -lh out/assets/

# ---- 3. bundle -----------------------------------------------------------
cd out && zip -qr ../hf_proof.zip assets 2>/dev/null; cd ..
echo "ZIP=$(stat -c%s hf_proof.zip 2>/dev/null || echo 0) bytes"
echo "== DONE =="
# task-id: 1797264962572226374
