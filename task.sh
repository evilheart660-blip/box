#!/usr/bin/env bash
set -uo pipefail
echo "== graphify install =="
python3 -m venv /tmp/gv >/dev/null 2>&1
/tmp/gv/bin/pip -q install graphifyy 2>&1 | tail -3
/tmp/gv/bin/graphify --help 2>&1 | head -30

echo "== fetch boxing-universe =="
rm -rf /tmp/bu && mkdir -p /tmp/bu
for i in 1 2 3 4; do
  curl -sL --retry 3 -o /tmp/bu.tar.gz https://codeload.github.com/evilheart660-blip/boxing-universe/tar.gz/refs/heads/master && tar -xzf /tmp/bu.tar.gz -C /tmp/bu --strip-components=1 && break
  sleep 8
done
cd /tmp/bu
/tmp/gv/bin/graphify extract . --code-only 2>&1 | tail -15
ls -la /tmp/bu | head -20
find /tmp/bu -maxdepth 2 -name 'graph*.json' -o -maxdepth 2 -name 'GRAPH_REPORT.md' -o -maxdepth 2 -name 'graph.html' | head
# task-id: 1798302800587987779
