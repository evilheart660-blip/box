#!/usr/bin/env bash
set -uo pipefail
echo "== fetch Godot 4.4.1 =="
curl -sL --retry 3 -o /tmp/godot.zip https://github.com/godotengine/godot/releases/download/4.4.1-stable/Godot_v4.4.1-stable_linux.x86_64.zip
unzip -o -q /tmp/godot.zip -d /tmp/godot
G=$(find /tmp/godot -maxdepth 1 -name 'Godot_v*' -type f | head -1); chmod +x "$G"
echo "godot: $("$G" --version 2>&1 | tail -1)"

echo "== fetch boxing-universe tarball =="
rm -rf /tmp/bu && mkdir -p /tmp/bu
ok=0
for i in 1 2 3 4 5 6; do
  if curl -sL --retry 3 -o /tmp/bu.tar.gz https://codeload.github.com/evilheart660-blip/boxing-universe/tar.gz/refs/heads/master && tar -xzf /tmp/bu.tar.gz -C /tmp/bu --strip-components=1; then ok=1; break; fi
  sleep 10
done
if [ "$ok" != 1 ]; then echo "FETCH_FAILED"; exit 1; fi
cd /tmp/bu

echo "== tests =="
"$G" --headless --path /tmp/bu --import >/dev/null 2>&1
timeout 90 "$G" --headless --path /tmp/bu -s res://15_QUALITY_ASSURANCE/functional_testing/test_runner.gd 2>&1 | grep -aE "^TEST FAIL|TEST SUMMARY|SCRIPT ERROR|visual_|arena_" | head -30
echo "test exit: ${PIPESTATUS[0]}"

echo "== render shots (xvfb, opengl fallback) =="
sudo apt-get install -y -qq xvfb >/dev/null 2>&1 || true
mkdir -p /tmp/shots
timeout 240 xvfb-run -a -s "-screen 0 1280x720x24" "$G" --path /tmp/bu --rendering-driver opengl3 -s res://15_QUALITY_ASSURANCE/render_shots.gd 2>&1 | grep -aE "SHOT |SCRIPT ERROR|ERROR: |OpenGL" | head -20
ls -la /tmp/shots/ || true
mkdir -p "${BOX_ROOT:-.}/shots" && cp /tmp/shots/*.png "${BOX_ROOT:-.}/shots/" 2>/dev/null || true; ls -la "${BOX_ROOT:-.}/shots/"
# task-id: 1798227014848040044
