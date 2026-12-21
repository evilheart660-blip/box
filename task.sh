#!/usr/bin/env bash
# Headless test + frame render for boxing-universe on Godot 4.4.1.
set -uo pipefail
echo "== fetch Godot 4.4.1 =="
curl -sL -o /tmp/godot.zip https://github.com/godotengine/godot/releases/download/4.4.1-stable/Godot_v4.4.1-stable_linux.x86_64.zip
unzip -o -q /tmp/godot.zip -d /tmp/godot
G=$(find /tmp/godot -maxdepth 1 -name 'Godot_v*' -type f | head -1)
chmod +x "$G"
echo "godot: $("$G" --version 2>&1 | tail -1)"

echo "== clone =="
rm -rf /tmp/bu
git clone -q --depth 1 https://github.com/evilheart660-blip/boxing-universe.git /tmp/bu
cd /tmp/bu
ls -la | head -20

echo "== import =="
"$G" --headless --path /tmp/bu --import 2>&1 | grep -vE "ALSA|^\s*$" | tail -25
echo "import exit: $?"

echo "== tests =="
"$G" --headless --path /tmp/bu -s res://tests/test_runner.gd 2>&1 | grep -vE "ALSA|^\s*$"
RC=${PIPESTATUS[0]}
echo "test exit: $RC"

echo "== main scene boot (3s) =="
timeout 15 "$G" --headless --path /tmp/bu --quit-after 60 2>&1 | grep -vE "ALSA|^\s*$" | tail -20
echo "boot exit: $?"
exit $RC
# task-id: 1797863515096696161
