#!/usr/bin/env bash
set -uo pipefail
echo "== install graphify + gdscript plugin =="
python3 -m venv /tmp/gv >/dev/null 2>&1
/tmp/gv/bin/pip -q install graphifyy 2>&1 | tail -1
/tmp/gv/bin/pip -q install "git+https://github.com/HARRYSONF0RD/graphify-gdscript" 2>&1 | tail -3
ls /tmp/gv/bin | grep -i graphify

echo "== fetch boxing-universe =="
rm -rf /tmp/bu && mkdir -p /tmp/bu
for i in 1 2 3 4; do
  curl -sL --retry 3 -o /tmp/bu.tar.gz https://codeload.github.com/evilheart660-blip/boxing-universe/tar.gz/refs/heads/master && tar -xzf /tmp/bu.tar.gz -C /tmp/bu --strip-components=1 && break
  sleep 8
done
cd /tmp/bu
printf '.godot/\nassets/\n*.glb\n' > .graphifyignore
echo "== graphify-gd update =="
timeout 240 /tmp/gv/bin/graphify-gd update . --force 2>&1 | grep -av "^$" | tail -25
echo "== graphify-out =="
ls -la graphify-out/ | head -20
echo "== queries =="
/tmp/gv/bin/graphify-gd explain "BxFighter.start_kick()" 2>&1 | head -30
echo "---"
/tmp/gv/bin/graphify-gd explain "BxFight._on_kick_pressed()" 2>&1 | head -25
echo "== package to artifact =="
cd /tmp/bu && tar -czf "${BOX_ROOT:-.}/graphify-out.tgz" graphify-out 2>/dev/null; ls -la "${BOX_ROOT:-.}/graphify-out.tgz"
# task-id: 1798308996062482297
