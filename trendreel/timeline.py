#!/usr/bin/env python3
"""Build scene timeline from measured VO durations.

Rule Zero: scene length comes from the VO line, never from a guess.
Every scene starts when its line starts and ends when its line ends.
"""
import json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
VID = os.path.join(HERE, "videos")

# scene slug per VO line index, per trend. Scene concept lives in scenes.py
TRENDS = {
    "t1": {
        "slug": "T1", "name": "AI Workflow", "repo": "Hmzbo/animation-skills",
        "pad": 0.33, "tail": 0.0,
        "scenes": ["hook", "code_first", "repo_real", "six_skills", "tree_real",
                   "pipeline", "terminal_real", "numbers", "render_truth", "cta"],
    },
    "t2": {
        "slug": "T2", "name": "3D Puffy Clay", "repo": "mrdoob/three.js",
        "pad": 0.32, "tail": 0.9,
        "scenes": ["macro_open", "claymorph", "drop", "orbit", "press",
                   "macro_close", "assemble", "carve_clay", "tension",
                   "gravity_cta", "cta"],
    },
    "t4": {
        "slug": "T4", "name": "Premium Motion Stack", "repo": "evilheart660-blip/agent-multi-skill",
        "pad": 0.33, "tail": 0.5,
        "scenes": ["strike_editor", "no_timeline", "real_code", "voice_wave",
                   "timeline_measure", "cloud_log", "specs", "split",
                   "beat_gate", "result_strip", "cta"],
    },
    "t3": {
        "slug": "T3", "name": "Kinetic Typography", "repo": "greensock/GSAP",
        "pad": 0.30, "tail": 0.85,
        "scenes": ["mass_fall", "lattice_split", "punch", "parallax_pan",
                   "og_roll", "bend", "underline_rise", "dolly_out",
                   "collapse"],
    },
}


def dur(path):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "default=nw=1:nk=1", path],
        capture_output=True, text=True)
    return float(out.stdout.strip())


def build(key):
    cfg = TRENDS[key]
    slug = cfg["slug"]
    lines = []
    n = 1
    while True:
        p = os.path.join(VID, f"{slug}_L{n:02d}.wav")
        if not os.path.exists(p):
            break
        lines.append({"n": n, "file": f"{slug}_L{n:02d}.wav", "dur": round(dur(p), 3)})
        n += 1

    if not lines:
        raise SystemExit(f"no VO for {slug}")

    scenes = cfg["scenes"]
    # scene count is driven by VO count; extra scene slots fall back to last concept
    t = 0.0
    out = []
    for i, ln in enumerate(lines):
        concept = scenes[i] if i < len(scenes) else scenes[-1]
        pad = cfg["pad"]
        start = round(t, 3)
        end = round(t + ln["dur"] + pad, 3)
        out.append({
            "i": i + 1,
            "concept": concept,
            "vo": ln["file"],
            "vo_dur": ln["dur"],
            "start": start,
            "end": end,
            "dur": round(end - start, 3),
        })
        t = end

    total = round(t + cfg["tail"], 3)
    return {
        "trend": key, "name": cfg["name"], "repo": cfg["repo"],
        "slug": slug, "fps": 30, "w": 1080, "h": 1920,
        "total": total, "scenes": out,
        "vo_total": round(sum(x["dur"] for x in lines), 3),
    }


if __name__ == "__main__":
    keys = sys.argv[1:] or ["t1", "t2", "t3"]
    allt = {}
    for k in keys:
        tl = build(k)
        allt[k] = tl
        print(f"{k}: {len(tl['scenes'])} scenes, total {tl['total']}s, vo {tl['vo_total']}s")
        for s in tl["scenes"]:
            print(f"  {s['i']:>2} {s['start']:>6.2f}-{s['end']:>6.2f} "
                  f"({s['dur']:>5.2f}s) {s['concept']}")
    dest = os.path.join(HERE, "timeline.json")
    merged = {}
    if os.path.exists(dest):
        try:
            merged = json.load(open(dest))
        except Exception:
            merged = {}
    merged.update(allt)
    with open(dest, "w") as f:
        json.dump(merged, f, indent=1)
    print("WROTE timeline.json")
