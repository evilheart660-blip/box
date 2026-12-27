#!/usr/bin/env bash
set -uo pipefail
echo "== fetch Godot 4.4.1 =="
curl -sL --retry 3 -o /tmp/godot.zip https://github.com/godotengine/godot/releases/download/4.4.1-stable/Godot_v4.4.1-stable_linux.x86_64.zip
unzip -o -q /tmp/godot.zip -d /tmp/godot
G=$(find /tmp/godot -maxdepth 1 -name 'Godot_v*' -type f | head -1); chmod +x "$G"
echo "godot: $("$G" --version 2>&1 | tail -1)"
echo "== fetch tarball =="
W=$(mktemp -d); ok=0
for i in 1 2 3 4 5 6 7 8; do
  if curl -sL --retry 3 -o "$W/bu.tar.gz" https://codeload.github.com/evilheart660-blip/boxing-universe/tar.gz/refs/heads/master && tar -xzf "$W/bu.tar.gz" -C "$W" --strip-components=1; then ok=1; break; fi
  sleep 12
done
if [ "$ok" != 1 ]; then echo FETCH_FAILED; exit 1; fi
cd "$W"
"$G" --headless --path "$W" --import >/dev/null 2>&1
sudo apt-get install -y -qq xvfb >/dev/null 2>&1 || true
echo "== drawcall probe =="
timeout 240 xvfb-run -a -s "-screen 0 1280x720x24" "$G" --path "$W" --rendering-driver opengl3 -s res://16_OPTIMIZATION/profiling/drawcall_probe.gd 2>&1 | grep -aE "DCPROBE|SCRIPT ERROR|Parse Error|ERROR: " | grep -avE "ALSA|is_inside_tree" | head -30
echo "== done =="
# task-id: 1798344020897031241
