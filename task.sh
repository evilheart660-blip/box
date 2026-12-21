#!/usr/bin/env bash
set -uo pipefail
curl -sL -o /tmp/godot.zip https://github.com/godotengine/godot/releases/download/4.4.1-stable/Godot_v4.4.1-stable_linux.x86_64.zip
unzip -o -q /tmp/godot.zip -d /tmp/godot
G=$(find /tmp/godot -maxdepth 1 -name 'Godot_v*' -type f | head -1); chmod +x "$G"
sudo apt-get update -qq >/dev/null 2>&1
sudo apt-get install -y -qq xvfb mesa-utils libgl1-mesa-dri >/dev/null 2>&1
echo "xvfb: $(command -v xvfb-run)"

mkdir -p /tmp/g
cat > /tmp/g/project.godot <<'EOF'
config_version=5

[application]
config/name="RenderTest"
run/main_scene="res://main.tscn"
config/features=PackedStringArray("4.3")

[rendering]
renderer/rendering_method="gl_compatibility"
anti_aliasing/quality/msaa_3d=2
EOF
cat > /tmp/g/main.tscn <<'EOF'
[gd_scene load_steps=2 format=3]

[ext_resource type="Script" path="res://main.gd" id="1"]

[node name="Main" type="Node3D"]
script = ExtResource("1")
EOF
cat > /tmp/g/main.gd <<'EOF'
extends Node3D

func _ready() -> void:
	var cam := Camera3D.new()
	cam.position = Vector3(0, 1.2, 3.2)
	add_child(cam)
	var light := DirectionalLight3D.new()
	light.rotation_degrees = Vector3(-40, 35, 0)
	light.light_energy = 1.6
	add_child(light)
	var env := WorldEnvironment.new()
	var e := Environment.new()
	e.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var mat := ProceduralSkyMaterial.new()
	mat.sky_top_color = Color(0.18, 0.35, 0.6)
	mat.sky_horizon_color = Color(0.85, 0.72, 0.55)
	sky.sky_material = mat
	e.sky = sky
	e.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	e.ambient_light_energy = 0.6
	e.glow_enabled = true
	env.environment = e
	add_child(env)

	var floor_mesh := MeshInstance3D.new()
	var pm := PlaneMesh.new(); pm.size = Vector2(8, 8)
	floor_mesh.mesh = pm
	var fm := StandardMaterial3D.new()
	fm.albedo_color = Color(0.32, 0.5, 0.34)
	fm.roughness = 0.85
	floor_mesh.material_override = fm
	add_child(floor_mesh)

	for i in range(3):
		var mi := MeshInstance3D.new()
		var sm := SphereMesh.new()
		sm.radius = 0.45; sm.height = 0.9
		mi.mesh = sm
		mi.position = Vector3(-1.1 + i * 1.1, 0.45 + i * 0.35, 0)
		var m := StandardMaterial3D.new()
		m.albedo_color = [Color(0.9,0.35,0.25), Color(0.95,0.8,0.2), Color(0.3,0.6,0.95)][i]
		m.metallic = 0.35; m.roughness = 0.25
		mi.material_override = m
		add_child(mi)

	await RenderingServer.frame_post_draw
	await RenderingServer.frame_post_draw
	var img := get_viewport().get_texture().get_image()
	img.save_png("/tmp/shots/shot.png")
	print("SHOT_SAVED ", img.get_width(), "x", img.get_height())
	get_tree().quit()
EOF
mkdir -p /tmp/shots
"$G" --headless --path /tmp/g --import 2>&1 | tail -2
echo "== render under xvfb =="
xvfb-run -a --server-args="-screen 0 1080x1920x24" "$G" --path /tmp/g --rendering-driver opengl3 --resolution 1080x1920 2>&1 | tail -6
ls -la /tmp/shots/ && cp /tmp/shots/shot.png "$GITHUB_WORKSPACE/shot.png" 2>/dev/null || cp /tmp/shots/shot.png ./shot.png
echo "== done =="
# task-id: 1797839507672021722
