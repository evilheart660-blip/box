#!/usr/bin/env bash
set -uo pipefail
echo "== tools present =="
for t in xvfb-run Xvfb glxinfo unzip curl; do echo "$t: $(command -v $t || echo MISSING)"; done
echo "== apt install =="
sudo apt-get update -qq 2>&1 | tail -2
sudo apt-get install -y -qq xvfb libgl1-mesa-dri libglx-mesa0 mesa-utils 2>&1 | tail -3
echo "xvfb-run: $(command -v xvfb-run || echo STILL-MISSING)"
ls /usr/lib/x86_64-linux-gnu/dri/ 2>/dev/null | head -5
echo "== end =="
# task-id: 1797840003324073982
