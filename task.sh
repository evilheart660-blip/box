#!/usr/bin/env bash
set -uo pipefail
curl -sL -o /tmp/godot.zip https://github.com/GodotEngine/godot/releases/download/4.4.1-stable/Godot_v4.4.1-stable_linux.x86_64.zip
unzip -o -q /tmp/godot.zip -d /tmp/godot
G=$(find /tmp/godot -maxdepth 1 -name 'Godot_v*' -type f | head -1); chmod +x "$G"
echo "godot $(basename $G)"

echo "== export templates (web) =="
mkdir -p ~/.local/share/godot/export_templates/4.4.1.stable
curl -sL -o /tmp/tp.tpz https://github.com/GodotEngine/godot/releases/download/4.4.1-stable/Godot_v4.4.1-stable_export_templates.tpz
ls -la /tmp/tp.tpz
unzip -o -q /tmp/tp.tpz -d /tmp/tpl
cp /tmp/tpl/templates/* ~/.local/share/godot/export_templates/4.4.1.stable/ 2>/dev/null
ls ~/.local/share/godot/export_templates/4.4.1.stable/ | grep -iE "web|android" | head

echo "== project =="
mkdir -p /tmp/game
cat > /tmp/game/project.godot <<'EOF'
config_version=5

[application]
config/name="TapCube"
run/main_scene="res://main.tscn"
config/features=PackedStringArray("4.3")

[display]
window/size/viewport_width=1080
window/size/viewport_height=1920
window/handheld/orientation=1
window/stretch/mode="canvas_items"

[rendering]
renderer/rendering_method="gl_compatibility"

[input_devices]
pointing/emulate_touch_from_mouse=true
EOF
cat > /tmp/game/main.tscn <<'EOF'
[gd_scene load_steps=2 format=3]

[ext_resource type="Script" path="res://main.gd" id="1"]

[node name="Main" type="Node3D"]
script = ExtResource("1")
EOF
cat > /tmp/game/main.gd <<'EOF'
extends Node3D
var t := 0.0
var cubes: Array[MeshInstance3D] = []
var score := 0
var label: Label

func _ready() -> void:
	var cam := Camera3D.new(); cam.position = Vector3(0, 2.6, 6.4); cam.rotation_degrees = Vector3(-18, 0, 0)
	add_child(cam)
	var l := DirectionalLight3D.new(); l.rotation_degrees = Vector3(-50, 30, 0); l.light_energy = 1.5
	l.shadow_enabled = true
	add_child(l)
	var we := WorldEnvironment.new(); var e := Environment.new()
	e.background_mode = Environment.BG_SKY
	var sky := Sky.new(); var m := ProceduralSkyMaterial.new()
	m.sky_top_color = Color(0.05, 0.07, 0.16); m.sky_horizon_color = Color(0.35, 0.22, 0.4)
	sky.sky_material = m; e.sky = sky
	e.ambient_light_source = Environment.AMBIENT_SOURCE_SKY; e.ambient_light_energy = 0.7
	e.glow_enabled = true; e.glow_intensity = 0.7
	we.environment = e; add_child(we)

	var ground := MeshInstance3D.new(); var pm := PlaneMesh.new(); pm.size = Vector2(20, 20)
	ground.mesh = pm
	var gm := StandardMaterial3D.new(); gm.albedo_color = Color(0.09, 0.1, 0.14); gm.roughness = 0.6; gm.metallic = 0.2
	ground.material_override = gm; add_child(ground)

	for i in range(5):
		var c := MeshInstance3D.new(); var bm := BoxMesh.new(); bm.size = Vector3(0.8, 0.8, 0.8)
		c.mesh = bm
		c.position = Vector3(-2.4 + i * 1.2, 0.4, -1.0 - i * 1.4)
		var mm := StandardMaterial3D.new()
		mm.albedo_color = Color.from_hsv(0.55 + i * 0.06, 0.75, 0.95)
		mm.metallic = 0.6; mm.roughness = 0.18
		mm.emission_enabled = true; mm.emission = mm.albedo_color; mm.emission_energy_multiplier = 0.25
		c.material_override = mm
		add_child(c); cubes.append(c)

	var ui := CanvasLayer.new(); add_child(ui)
	label = Label.new()
	label.text = "TAP TO SCORE: 0"
	label.add_theme_font_size_override("font_size", 64)
	label.position = Vector2(60, 120)
	ui.add_child(label)

func _input(ev: InputEvent) -> void:
	if ev is InputEventScreenTouch and ev.pressed or (ev is InputEventMouseButton and ev.pressed):
		score += 1
		label.text = "TAP TO SCORE: " + str(score)
		for i in range(cubes.size()):
			var tw := create_tween()
			tw.tween_property(cubes[i], "position:y", 1.6, 0.12)
			tw.tween_property(cubes[i], "position:y", 0.4, 0.22).set_trans(Tween.TRANS_BOUNCE).set_ease(Tween.EASE_OUT)

func _process(delta: float) -> void:
	t += delta
	for i in range(cubes.size()):
		cubes[i].rotation.y += delta * (0.6 + i * 0.15)
		cubes[i].rotation.x += delta * 0.25
EOF

cat > /tmp/game/export_presets.cfg <<'EOF'
[preset.0]

name="Web"
platform="Web"
runnable=true
advanced_options=false
dedicated_server=false
custom_features=""
export_filter="all_resources"
include_filter=""
exclude_filter=""
export_path="build/web/index.html"
encryption_include_filters=""
encryption_exclude_filters=""
encrypt_pck=false
encrypt_directory=false
script_export_mode=2

[preset.0.options]

custom_template/debug=""
custom_template/release=""
variant/extensions_support=false
variant/thread_support=false
vram_texture_compression/for_desktop=true
vram_texture_compression/for_mobile=false
html/export_icon=true
html/custom_html_shell=""
html/head_include=""
html/canvas_resize_policy=2
html/focus_canvas_on_start=true
html/experimental_virtual_keyboard=false
progressive_web_app/enabled=false
EOF

"$G" --headless --path /tmp/game --import > /tmp/i2.log 2>&1; echo "import=$?"
mkdir -p /tmp/game/build/web
echo "== web export =="
"$G" --headless --path /tmp/game --export-release "Web" /tmp/game/build/web/index.html > /tmp/e2.log 2>&1
echo "export=$?"
grep -iE "error|fail|missing" /tmp/e2.log | head -8
ls -la /tmp/game/build/web/ 2>/dev/null
du -sh /tmp/game/build/web 2>/dev/null
mkdir -p "$GITHUB_WORKSPACE/gameout" && cp -r /tmp/game/build/web/* "$GITHUB_WORKSPACE/gameout/" 2>/dev/null && echo COPIED
# task-id: 1797840449309395855
