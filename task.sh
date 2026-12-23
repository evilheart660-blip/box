#!/usr/bin/env bash
set -uo pipefail
echo "== fetch Godot 4.4.1 =="
curl -sL -o /tmp/godot.zip https://github.com/godotengine/godot/releases/download/4.4.1-stable/Godot_v4.4.1-stable_linux.x86_64.zip
unzip -o -q /tmp/godot.zip -d /tmp/godot
G=$(find /tmp/godot -maxdepth 1 -name 'Godot_v*' -type f | head -1); chmod +x "$G"
echo "== clone =="
rm -rf /tmp/bu
git clone -q https://github.com/evilheart660-blip/boxing-universe.git /tmp/bu
cd /tmp/bu
echo "HEAD: $(git log -1 --oneline)"
echo "== import =="
"$G" --headless --path /tmp/bu --import >/dev/null 2>&1
echo "== run raw =="
timeout 60 "$G" --headless --path /tmp/bu -s res://15_QUALITY_ASSURANCE/functional_testing/test_runner.gd 2>&1 | tail -40
echo "exit: ${PIPESTATUS[0]}"
# task-id: 1798055835960870749
