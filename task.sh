#!/usr/bin/env bash
set -uo pipefail
W="${BOX_ROOT:-$PWD}/rea"
mkdir -p "$W/app"
echo "=== Node: $(node -v) ==="

echo "=== INSTALL ==="
npm install -g rea-agents@7.1.0 --no-audit --no-fund 2>&1 | tail -n 3
which rea; rea --version

echo "=== BUILD TINY JS APP ==="
cat > "$W/app/package.json" <<'JSON'
{"name":"demo","version":"1.0.0","main":"index.js"}
JSON
cat > "$W/app/index.js" <<'JS'
const API_KEY = "hunter2-abcdef";
function makeCode(seed){ return ((seed * 2654435761) >>> 0) % 1000000; }
function url(){ return "https://api.example.com/v1/codes"; }
module.exports = { makeCode, API_KEY, url };
JS
echo "throw new Error('MUST NOT EXECUTE');" >> "$W/app/index.js"
ls -la "$W/app"

echo "=== ANALYZE JS APP ==="
timeout 420 rea analyze-javascript-application "$W/app" --json > "$W/out.json" 2> "$W/err.txt"
RC=$?
echo "analyze_rc=$RC"
echo "--- stderr tail ---"; tail -n 15 "$W/err.txt"
echo "--- stdout bytes: $(wc -c < "$W/out.json") ---"
head -c 1200 "$W/out.json"; echo
echo "--- keys/stats ---"
node -e '
const fs=require("fs");
try{
 const d=JSON.parse(fs.readFileSync(process.argv[1],"utf8"));
 console.log("top_keys:",Object.keys(d).join(","));
 const nr=d?.data?.normalized_result||{};
 console.log("nr_keys:",Object.keys(nr).join(","));
 console.log("stats:",JSON.stringify(nr.statistics||{}).slice(0,500));
 const s=JSON.stringify(d);
 for(const k of ["hunter2","makeCode","api.example.com","MUST NOT EXECUTE"]) console.log("contains",k,":",s.includes(k));
}catch(e){console.log("parse_fail",e.message)}
' "$W/out.json"

echo "=== SINGLE FILE (expect unsupported_target) ==="
timeout 200 rea analyze-javascript-application "$W/app/index.js" --json > "$W/o2.json" 2>/dev/null
echo "single_file_rc=$?"
head -c 500 "$W/o2.json"; echo

echo "=== CAPABILITIES ==="
timeout 200 rea capabilities --json 2>&1 | head -c 1200; echo

echo "=== TERMUX BUILD NOTE ==="
node -e 'const p=require(require("child_process").execSync("npm root -g").toString().trim()+"/rea-agents/package.json");console.log("bin:",JSON.stringify(p.bin),"engines:",JSON.stringify(p.engines))'
echo "=== DONE ==="
# task-id: 1796916676764276448
