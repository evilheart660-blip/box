#!/usr/bin/env bash
# Verify boxing-universe tests, then export a realistic rigged boxer GLB via ara3d (MIT/CC0).
set -uo pipefail
echo "== fetch Godot 4.4.1 =="
curl -sL -o /tmp/godot.zip https://github.com/godotengine/godot/releases/download/4.4.1-stable/Godot_v4.4.1-stable_linux.x86_64.zip
unzip -o -q /tmp/godot.zip -d /tmp/godot
G=$(find /tmp/godot -maxdepth 1 -name 'Godot_v*' -type f | head -1); chmod +x "$G"
echo "godot: $("$G" --version 2>&1 | tail -1)"

echo "== clone =="
rm -rf /tmp/bu
git clone -q --depth 1 https://github.com/evilheart660-blip/boxing-universe.git /tmp/bu
cd /tmp/bu
"$G" --headless --path /tmp/bu --import 2>&1 | grep -vE "ALSA|^\s*$" | tail -5

echo "== tests =="
"$G" --headless --path /tmp/bu -s res://tests/test_runner.gd 2>&1 | grep -E "^TEST (FAIL|SUMMARY)|SCRIPT ERROR" | head -20
echo "test exit: ${PIPESTATUS[0]}"

echo "== node + ara3d =="
node -v 2>/dev/null || { curl -sL https://nodejs.org/dist/v22.11.0/node-v22.11.0-linux-x64.tar.xz -o /tmp/node.tar.xz && tar -xf /tmp/node.tar.xz -C /tmp && export PATH=/tmp/node-v22.11.0-linux-x64/bin:$PATH; }
node -v; npm -v
mkdir -p /tmp/ara && cd /tmp/ara
echo "-- export boxer GLB --"
timeout 600 npx -y ara3d export --preset "The MMA Fighter" --detail low --animations fight_idle,punch_combo,block,walk,idle --formats glb --out boxer_glb 2>&1 | tail -25
ls -la /tmp/ara/boxer_glb 2>/dev/null | head -20
# task-id: 1797909579769208538
