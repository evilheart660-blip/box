#!/usr/bin/env bash
set -uo pipefail
echo "== fetch Godot 4.4.1 headless =="
curl -sL -o /tmp/godot.zip https://github.com/godotengine/godot/releases/download/4.4.1-stable/Godot_v4.4.1-stable_linux.x86_64.zip
unzip -o -q /tmp/godot.zip -d /tmp/godot
G=$(find /tmp/godot -maxdepth 1 -name 'Godot_v*' -type f | head -1)
chmod +x "$G"; echo "binary: $G"; "$G" --version

echo "== minimal project =="
mkdir -p /tmp/p
cat > /tmp/p/project.godot <<'EOF'
config_version=5

[application]
config/name="SmokeTest"
run/main_scene="res://main.tscn"
config/features=PackedStringArray("4.3")

[rendering]
renderer/rendering_method="gl_compatibility"
EOF
cat > /tmp/p/main.tscn <<'EOF'
[gd_scene load_steps=2 format=3]

[ext_resource type="Script" path="res://main.gd" id="1"]

[node name="Main" type="Node3D"]
script = ExtResource("1")
EOF
cat > /tmp/p/main.gd <<'EOF'
extends Node3D
func _ready() -> void:
	var n := 0
	for i in range(5):
		n += i
	print("SMOKE_OK sum=", n, " godot=", Engine.get_version_info()["string"])
	get_tree().quit()
EOF

echo "== import =="
"$G" --headless --path /tmp/p --import 2>&1 | tail -5
echo "== run =="
"$G" --headless --path /tmp/p 2>&1 | tail -8
echo "== exit: $? =="
# task-id: 1797839215345930935
