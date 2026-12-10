#!/usr/bin/env bash
# REA smoke test in GitHub Actions runner
set -uo pipefail
echo "=== ENV ==="
uname -a; node -v; npm -v; echo "cpu=$(nproc)"

echo "=== INSTALL (npm global, pinned) ==="
npm install -g rea-agents@7.1.0 --no-audit --no-fund 2>&1 | tail -n 15
echo "install_rc=$?"
which rea || true

echo "=== VERSION ==="
timeout 120 rea --version 2>&1 | tail -n 5

echo "=== HELP (head) ==="
timeout 120 rea --help 2>&1 | head -n 60

echo "=== DOCTOR ==="
timeout 240 rea doctor --json 2>&1 | head -c 3000; echo

echo "=== BUILD TINY JS APP ==="
mkdir -p /work/app
cat > /work/app/package.json <<'JSON'
{"name":"demo","version":"1.0.0","main":"index.js"}
JSON
cat > /work/app/index.js <<'JS'
const secret = "hunter2";
function makeCode(seed){ return ((seed * 2654435761) >>> 0) % 1000000; }
module.exports = { makeCode, secret };
JS
echo "throw new Error('must not execute');" >> /work/app/index.js

echo "=== ANALYZE JS APP (JSON) ==="
timeout 420 rea analyze-javascript-application /work/app --json > /work/out.json 2> /work/err.txt
echo "analyze_rc=$?"
echo "--- stderr (tail) ---"; tail -n 20 /work/err.txt
echo "--- stdout bytes: $(wc -c < /work/out.json) ---"
head -c 2500 /work/out.json; echo
echo "--- top-level keys ---"
node -e 'const fs=require("fs");try{const d=JSON.parse(fs.readFileSync("/work/out.json","utf8"));console.log(Object.keys(d).join(","));console.log("stats:",JSON.stringify(d?.data?.normalized_result?.statistics||{}).slice(0,600));}catch(e){console.log("parse_fail",e.message)}'

echo "=== UNSUPPORTED TARGET PATH ==="
timeout 200 rea analyze-javascript-application /work/app/index.js --json > /work/out2.json 2>/dev/null
echo "single_file_rc=$?"
head -c 600 /work/out2.json; echo

echo "=== TERMUX-RELATED DEPS PRESENT? ==="
ls "$(npm root -g)/rea-agents/dist" 2>/dev/null | head -20
echo "=== DONE ==="
# task-id: 1796916529617811447
