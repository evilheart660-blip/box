# gen_timeline.py - build timeline_r1.json from measured VO durations (vo_dur.txt).
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
durs = {}
p = os.path.join(HERE, "vo_dur.txt")
for line in open(p):
    parts = line.split()
    if len(parts) == 2:
        durs[parts[0]] = float(parts[1])
print("measured:", durs)

# scene -> (vo tag, extra hold, share of that VO line)
# L5 covers three step scenes, split equally. L6 covers payoff only; loop is silent.
PLAN = [
    ("s_hook",    "L1", 0.55, 1.0),
    ("s_problem", "L2", 0.15, 1.0),
    ("s_proof",   "L3", 0.35, 1.0),
    ("s_numbers", "L4", 0.30, 1.0),
    ("s_step1",   "L5", 0.00, 1/3),
    ("s_step2",   "L5", 0.00, 1/3),
    ("s_step3",   "L5", 0.00, 1/3),
    ("s_payoff",  "L6", 0.45, 1.0),
    ("s_loop",    None, 0.00, 1.0),
]
LOOP_DUR = 0.85
TAIL = 0.0

t = 0.0
scenes = []
for sid, tag, extra, share in PLAN:
    if sid == "s_loop":
        d = LOOP_DUR
    else:
        d = durs.get(tag, 3.0) * share + extra
    scenes.append({"id": sid, "vo": tag, "start": round(t, 3),
                   "dur": round(d, 3), "end": round(t + d, 3)})
    t += d
TOTAL = round(t + TAIL, 3)

tl = {"total": TOTAL, "fps": 30, "w": 1080, "h": 1920, "scenes": scenes}
json.dump(tl, open(os.path.join(HERE, "timeline_r1.json"), "w"), indent=1)
print("TOTAL", TOTAL)
for s in scenes:
    print("  ", s["id"], s["start"], s["dur"])
