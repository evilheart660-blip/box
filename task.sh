#!/usr/bin/env bash
set -uo pipefail
curl -sL -o /tmp/godot.zip https://github.com/GodotEngine/godot/releases/download/4.4.1-stable/Godot_v4.4.1-stable_linux.x86_64.zip 2>/dev/null || true
unzip -o -q /tmp/godot.zip -d /tmp/godot 2>&1 | tail -2
G=$(find /tmp/godot -maxdepth 1 -name 'Godot_v*' -type f 2>/dev/null | head -1)
echo "godot=$(basename "${G:-NONE}")"
[ -n "$G" ] || { echo "GODOT_MISSING"; exit 1; }
chmod +x "$G"

mkdir -p /tmp/gpad
cat > /tmp/gpad/project.godot <<'EOF'
config_version=5

[application]
config/name="PadTest"
run/main_scene="res://main.tscn"
config/features=PackedStringArray("4.3")

[rendering]
renderer/rendering_method="gl_compatibility"
anti_aliasing/quality/msaa_3d=2
EOF
cat > /tmp/gpad/main.tscn <<'EOF'
[gd_scene load_steps=2 format=3]

[ext_resource type="Script" path="res://main.gd" id="1"]

[node name="Main" type="Node3D"]
script = ExtResource("1")
EOF
cat > /tmp/gpad/main.gd <<'EOF'
extends Node3D

func _ready() -> void:
	var cam := Camera3D.new()
	cam.position = Vector3(0, 1.2, 3.4)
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

	var floor_mi := MeshInstance3D.new()
	var pm := PlaneMesh.new(); pm.size = Vector2(8, 8)
	floor_mi.mesh = pm
	var fm := StandardMaterial3D.new()
	fm.albedo_color = Color(0.32, 0.5, 0.34)
	floor_mi.material_override = fm
	add_child(floor_mi)

	for i in range(3):
		var mi := MeshInstance3D.new()
		var sm := SphereMesh.new(); sm.radius = 0.45; sm.height = 0.9
		mi.mesh = sm
		mi.position = Vector3(-1.1 + i * 1.1, 0.45 + i * 0.35, 0)
		var m := StandardMaterial3D.new()
		m.albedo_color = [Color(0.9,0.35,0.25), Color(0.95,0.8,0.2), Color(0.3,0.6,0.95)][i]
		m.metallic = 0.4; m.roughness = 0.25
		mi.material_override = m
		add_child(mi)

	await RenderingServer.frame_post_draw
	await RenderingServer.frame_post_draw
	await RenderingServer.frame_post_draw
	var img := get_viewport().get_texture().get_image()
	var err := img.save_png("/tmp/shots/shot.png")
	print("SHOT err=", err, " size=", img.get_width(), "x", img.get_height())
	get_tree().quit()
EOF
mkdir -p /tmp/shots
"$G" --headless --path /tmp/gpad --import > /tmp/imp.log 2>&1
echo "import exit=$?"
export LIBGL_ALWAYS_SOFTWARE=1
xvfb-run -a --server-args="-screen 0 1080x1920x24" "$G" --path /tmp/gpad --rendering-driver opengl3 --resolution 1080x1920 > /tmp/run.log 2>&1
echo "render exit=$?"
grep -iE "SHOT|error|opengl|vulkan|display" /tmp/run.log | head -12
ls -la /tmp/shots/ 2>/dev/null
cp /tmp/shots/shot.png ./shot.png 2>/dev/null && echo COPIED || echo NO_PNG
# task-id: 1797840209334910302
