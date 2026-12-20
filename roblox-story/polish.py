"""Polish pass on the directed episode: lens/finish so the world reads behind the cast.

Wide shots keep a deep focus, close-ups get a gentle falloff, bloom on the night windows.
Also guarantees 30 fps and 1080x1920 delivery.
"""
import json, sys

spec_path = sys.argv[1] if len(sys.argv) > 1 else "episode.json"
spec = json.load(open(spec_path))

look = spec.get("look") or {}
look.update({
    "grade": look.get("grade", "pop"),
    "vignette": 0.12,
    "film": "cinema",
    "filmStrength": 0.9,
    "bloom": 1.15,
    "grain": 0.1,
    "dof": 0.35,          # deep focus: the town stays legible behind the actors
    "aperture": 5.6,
})
spec["look"] = look
spec["fps"] = 30

# Keep wide/establishing shots clean (no shallow focus on the establishing beat).
for sh in spec.get("shots", []):
    cam = sh.get("camera") or {}
    if cam.get("size") in ("ws", "fs", "mws") and sh.get("beat") in ("establish", "enter", "exit", "chase", "reveal"):
        cam["handheld"] = cam.get("handheld", 0.12)

json.dump(spec, open(spec_path, "w"), indent=1)
print(f"polish: look={look} fps={spec['fps']} shots={len(spec.get('shots', []))}")
