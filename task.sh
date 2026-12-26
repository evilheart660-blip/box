#!/usr/bin/env bash
set -uo pipefail
echo "== graphify stats on latest boxing-universe =="
python3 -m venv /tmp/gv >/dev/null 2>&1
/tmp/gv/bin/pip -q install graphifyy 2>&1 | tail -2
rm -rf /tmp/bu && mkdir -p /tmp/bu
for i in 1 2 3 4; do
  curl -sL --retry 3 -o /tmp/bu.tar.gz https://codeload.github.com/evilheart660-blip/boxing-universe/tar.gz/refs/heads/master && tar -xzf /tmp/bu.tar.gz -C /tmp/bu --strip-components=1 && break
  sleep 8
done
cd /tmp/bu
/tmp/gv/bin/graphify extract . --code-only 2>&1 | grep -aiE 'node|edge|file|language|unsupported|gdscript|\.gd' | tail -20
ls -la graphify-out/ 2>/dev/null | head
python3 - <<'PY'
import json, collections, os
p='/tmp/bu/graphify-out/graph.json'
if not os.path.exists(p):
    print('NO GRAPH'); raise SystemExit
g=json.load(open(p))
print("top keys", list(g.keys())[:10])
nodes=g.get('nodes', g.get('elements',{}).get('nodes',[]))
print("nodes", len(nodes))
c=collections.Counter()
for n in nodes[:20000]:
    f=n.get('source_file') or n.get('source') or n.get('file') or ''
    c[os.path.splitext(f)[1] or '?'] += 1
print("by ext", c.most_common(10))
for n in nodes[:5]: print({k:n.get(k) for k in ('id','label','type','source_file','language')})
PY
head -40 /tmp/bu/GRAPH_REPORT.md 2>/dev/null || head -40 /tmp/bu/graphify-out/GRAPH_REPORT.md 2>/dev/null || true
# task-id: 1798303592076586827
