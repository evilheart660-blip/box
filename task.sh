#!/usr/bin/env bash
set -uo pipefail
curl -sL --retry 3 -o /tmp/godot.zip https://github.com/godotengine/godot/releases/download/4.4.1-stable/Godot_v4.4.1-stable_linux.x86_64.zip
unzip -o -q /tmp/godot.zip -d /tmp/godot
G=$(find /tmp/godot -maxdepth 1 -name 'Godot_v*' -type f | head -1); chmod +x "$G"
rm -rf /tmp/bu && mkdir -p /tmp/bu
for i in 1 2 3 4 5 6 7 8; do
  if curl -sL --retry 3 -o /tmp/bu.tar.gz https://codeload.github.com/evilheart660-blip/boxing-universe/tar.gz/refs/heads/master && tar -xzf /tmp/bu.tar.gz -C /tmp/bu --strip-components=1; then
    break
  fi
  echo "tarball attempt $i failed, retrying..."
  sleep 15
done
cd /tmp/bu
"$G" --headless --path /tmp/bu --import >/dev/null 2>&1
timeout 60 "$G" --headless --path /tmp/bu -s res://15_QUALITY_ASSURANCE/diag_anim5.gd 2>&1 | grep -aE "D5|SCRIPT ERROR"
# task-id: 1798112870472690138
