#!/usr/bin/env bash
set -uo pipefail
echo "== fetch Godot 4.4.1 =="
curl -sL -o /tmp/godot.zip https://github.com/godotengine/godot/releases/download/4.4.1-stable/Godot_v4.4.1-stable_linux.x86_64.zip
unzip -o -q /tmp/godot.zip -d /tmp/godot
G=$(find /tmp/godot -maxdepth 1 -name 'Godot_v*' -type f | head -1); chmod +x "$G"
echo "godot: $("$G" --version 2>&1 | tail -1)"
echo "== clone boxing-universe =="
rm -rf /tmp/bu
git clone -q https://github.com/evilheart660-blip/boxing-universe.git /tmp/bu
cd /tmp/bu
echo "== import pass (rebuild class cache) =="
"$G" --headless --path /tmp/bu --import 2>&1 | tail -3
echo "== tests =="
"$G" --headless --path /tmp/bu -s res://15_QUALITY_ASSURANCE/functional_testing/test_runner.gd 2>&1 | grep -E "^TEST |SCRIPT ERROR|ERROR:" | grep -vE "ALSA|is_inside_tree|space\" is null|body_test" | head -30
echo "test exit: ${PIPESTATUS[0]}"
echo "== main scene =="
timeout 10 "$G" --headless --path /tmp/bu --quit-after 60 2>&1 | grep -vE "ALSA|is_inside_tree|space\" is null" | tail -10
# task-id: 1797937349951549875
