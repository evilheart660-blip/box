#!/usr/bin/env bash
set -uo pipefail
curl -sL -o /tmp/godot.zip https://github.com/godotengine/godot/releases/download/4.4.1-stable/Godot_v4.4.1-stable_linux.x86_64.zip
unzip -o -q /tmp/godot.zip -d /tmp/godot
G=$(find /tmp/godot -maxdepth 1 -name 'Godot_v*' -type f | head -1); chmod +x "$G"
rm -rf /tmp/bu && git clone -q https://github.com/evilheart660-blip/boxing-universe.git /tmp/bu
cd /tmp/bu && echo "HEAD: $(git log -1 --oneline)"
"$G" --headless --path /tmp/bu --import >/dev/null 2>&1
timeout 60 "$G" --headless --path /tmp/bu -s res://15_QUALITY_ASSURANCE/diag_anim2.gd 2>&1 | grep -E "DIAG|ERROR|WARNING: Anim" | head -30
# task-id: 1798048292213443009
