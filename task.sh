#!/usr/bin/env bash
set -uo pipefail
cd /tmp
echo "== download Pick-n-Punch =="
curl -sL -o pnp.zip https://github.com/Platymek/Pick-n-Punch/archive/refs/heads/master.zip
unzip -o -q pnp.zip
cd Pick-n-Punch-master
echo "== key assets =="
find . -name "*.glb" | head -10
echo "-- animation/library files --"
find . -iname "*anim*" -o -iname "*library*" -o -name "*.tres" | grep -iE "anim|box|combat|player|opponent" | head -30
echo "-- scenes structure --"
find Scenes -name "*.tscn" | head -20
echo "-- scripts --"
find . -name "*.gd" | xargs wc -l 2>/dev/null | sort -rn | head -12
echo "== sizes =="
du -sh . ; du -sh --max-depth=1 . 2>/dev/null | sort -rh | head -12
# task-id: 1797917474901154542
