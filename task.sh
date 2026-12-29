#!/usr/bin/env bash
# Phase 17 gate probe: can Godot 4.4.1 export an Android APK headless in the sandbox?
set -uo pipefail
echo "== fetch Godot 4.4.1 =="
curl -sL -o /tmp/godot.zip https://github.com/godotengine/godot/releases/download/4.4.1-stable/Godot_v4.4.1-stable_linux.x86_64.zip
unzip -o -q /tmp/godot.zip -d /tmp/godot
G=$(find /tmp/godot -maxdepth 1 -name 'Godot_v*' -type f | head -1); chmod +x "$G"
echo "godot: $("$G" --version 2>&1 | tail -1)"
echo "== export templates =="
T=$HOME/.local/share/godot/export_templates/4.4.1.stable
mkdir -p "$T"
curl -sL -o /tmp/tp.tpz https://github.com/godotengine/godot/releases/download/4.4.1-stable/Godot_v4.4.1-stable_export_templates.tpz
unzip -o -q /tmp/tp.tpz -d /tmp/tpl
cp /tmp/tpl/templates/* "$T"/ 2>/dev/null
ls "$T" | grep -iE 'android|version' | head
echo "== toolchain probe =="
for t in java keytool apksigner zipalign adb sdkmanager; do printf '%s: %s
' "$t" "$(command -v $t || echo MISSING)"; done
echo "== clone boxing-universe =="
W=$(mktemp -d)
git clone -q --depth 1 https://github.com/evilheart660-blip/boxing-universe.git "$W"
cd "$W"
"$G" --headless --path "$W" --import 2>&1 | tail -2
echo "== android export (debug) =="
mkdir -p build
timeout 300 "$G" --headless --path "$W" --export-debug "Android" "$W/build/boxing-universe.apk" > /tmp/exp.log 2>&1
echo "export rc=$?"
grep -aiE 'error|missing|no such|fail|not found|sign|keystore|template' /tmp/exp.log | head -20
ls -la "$W/build/" 2>/dev/null | head
# task-id: 1798524033147967702
