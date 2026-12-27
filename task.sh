#!/usr/bin/env bash
set -uo pipefail
W=$(mktemp -d)
for i in 1 2 3 4 5; do
  curl -sL --retry 3 -o "$W/bu.tar.gz" https://codeload.github.com/evilheart660-blip/boxing-universe/tar.gz/refs/heads/master && tar -xzf "$W/bu.tar.gz" -C "$W" --strip-components=1 && break
  sleep 10
done
if [ ! -f "$W/project.godot" ]; then echo FETCH_FAILED; exit 1; fi
if [ ! -x /tmp/godot/Godot_v4.4.1-stable_linux.x86_64 ]; then
  curl -sL --retry 3 -o /tmp/godot.zip https://github.com/godotengine/godot/releases/download/4.4.1-stable/Godot_v4.4.1-stable_linux.x86_64.zip
  unzip -o -q /tmp/godot.zip -d /tmp/godot
fi
G=/tmp/godot/Godot_v4.4.1-stable_linux.x86_64; chmod +x "$G"
"$G" --headless --path "$W" --import >/dev/null 2>&1
echo "== count =="
timeout 90 "$G" --headless --path "$W" -s res://16_OPTIMIZATION/profiling/drawcall_count.gd 2>&1 | grep -aE "COUNT|SCRIPT ERROR|Parse Error" | head -10
echo "== tests =="
timeout 120 "$G" --headless --path "$W" -s res://15_QUALITY_ASSURANCE/functional_testing/test_runner.gd 2>&1 | grep -aE "TEST FAIL|TEST SUMMARY|SCRIPT ERROR" | head -10
echo "== profiler =="
sudo apt-get install -y -qq xvfb >/dev/null 2>&1 || true
timeout 200 xvfb-run -a -s "-screen 0 1280x720x24" "$G" --path "$W" --rendering-driver opengl3 -s res://16_OPTIMIZATION/profiling/profiler.gd 2>&1 | grep -aE "PERF|SCRIPT ERROR|Parse Error" | head -5
echo "== shots =="
mkdir -p /tmp/shots
timeout 240 xvfb-run -a -s "-screen 0 1280x720x24" "$G" --path "$W" --rendering-driver opengl3 -s res://15_QUALITY_ASSURANCE/render_shots.gd 2>&1 | grep -aE "SHOT |SCRIPT ERROR" | head -10
mkdir -p "${BOX_ROOT:-.}/shots" && cp /tmp/shots/*.png "${BOX_ROOT:-.}/shots/" 2>/dev/null || true
ls "${BOX_ROOT:-.}/shots/" 2>/dev/null | head
echo "== done =="
# task-id: 1798350366416097999
