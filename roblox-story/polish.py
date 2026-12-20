"""Polish pass: stop the "everything is a zoomed close-up" look and let the town read.

 1. Delivery 30 fps, 1080x1920, English captions.
 2. No `zoom_punch` and no push-ins on plain dialogue: snap zooms became the whole video's
    grammar. Movement is kept only where the beat earns it (realize / reveal / gag / chase).
 3. Wide coverage: every dialogue shot is at least a medium (ms). Tight singles (cu/ecu) are
    rationed to a small number of emotional peaks, the rest are widened a step.
 4. Shorter glass: ms 32mm, mcu 38mm, ws 24mm - the street, houses and cafe stay visible.
 5. Deep focus (small dof, f/8) + mild bloom/grain instead of a blurred backdrop.
"""
import json, sys
from collections import Counter

spec_path = sys.argv[1] if len(sys.argv) > 1 else "episode.json"
spec = json.load(open(spec_path))
shots = spec.get("shots", [])

TIGHT = {"cu", "ecu"}
WIDEN = {"ecu": "ms", "cu": "ms", "mcu": "ms", "ms": "mws"}
LENS = {"ecu": 50, "cu": 45, "mcu": 38, "ms": 32, "mws": 28, "ws": 24, "fs": 26, "insert": 45}

PEAKS = {"gag", "reveal", "realize", "button", "reaction"}  # beats that may still go tight
tight_allow = max(4, len(shots) // 10)                       # ~10% of the film

tight_used = 0
prev = None
for sh in shots:
    cam = sh.get("camera") or {}
    sh["camera"] = cam
    size = cam.get("size", "ms")
    beat = sh.get("beat", "")
    is_dialogue = bool(sh.get("dialogue"))

    if cam.get("move") == "zoom_punch":
        cam["move"] = "static"
    if cam.get("move") == "push_in" and is_dialogue and beat not in PEAKS:
        cam["move"] = "static"
    if cam.get("move") in ("dolly_zoom",):
        cam["move"] = "push_in" if beat in PEAKS else "static"

    if size in TIGHT:
        if beat in PEAKS and tight_used < tight_allow:
            tight_used += 1
        else:
            size = WIDEN[size]

    # no two consecutive shots on the same subject at the same size
    key = (str(cam.get("subject")), size)
    if prev == key:
        size = WIDEN.get(size, size)
        if cam.get("side") in ("left", "right"):
            cam["side"] = "right" if cam.get("side") == "left" else "left"

    cam["size"] = size
    cam["lens"] = LENS.get(size, 36)
    if size in ("ws", "fs", "mws"):
        cam["handheld"] = min(float(cam.get("handheld") or 0.0), 0.1)
    prev = (str(cam.get("subject")), size)

look = spec.get("look") or {}
look.update({
    "grade": look.get("grade", "pop"),
    "vignette": 0.08,
    "film": "cinema",
    "filmStrength": 0.8,
    "bloom": 1.05,
    "grain": 0.06,
    "dof": 0.18,
    "aperture": 8,
})
spec["look"] = look
spec["fps"] = 30
spec["captions"] = "en"

json.dump(spec, open(spec_path, "w"), indent=1)

sizes = Counter((sh.get("camera") or {}).get("size") for sh in shots)
tight = sum(v for k, v in sizes.items() if k in TIGHT)
print(f"polish: shots={len(shots)} sizes={dict(sizes)} tight={tight} tight_ratio={tight / max(1, len(shots)):.2f}")
