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
[ "$ok" = 1 ] || { echo FETCH_FAILED; exit 1; }
cd /tmp/bu

echo "== import =="
timeout 180 "$G" --headless --path /tmp/bu --import >/dev/null 2>&1
echo "import exit=$?"

echo "== tests (latest master) =="
timeout 150 "$G" --headless --path /tmp/bu -s res://15_QUALITY_ASSURANCE/functional_testing/test_runner.gd 2>&1 \
  | grep -aE "^TEST FAIL|TEST SUMMARY|SCRIPT ERROR|Parse Error|ERROR:" | grep -avE "ALSA|is_inside_tree|space\" is null|body_test" | head -40
echo "tests done"

echo "== headless main-scene smoke (60 frames) =="
timeout 20 "$G" --headless --path /tmp/bu --quit-after 60 2>&1 | grep -aE "SCRIPT ERROR|ERROR:|Parse Error" | grep -avE "ALSA|is_inside_tree|space\" is null|body_test" | head -10
echo "smoke done"
# task-id: 1798284775311355252
