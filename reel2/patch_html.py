#!/usr/bin/env python3
"""patch_html.py - build reel2/index.html from index_template.html + voice/timeline_new.json.

Also applies the 2027 scene set (reel2/scenes_2027.js) and the
scene-time remap (mapT) so the animation timings follow the new VO.
"""
import re, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
TPL = os.path.join(HERE, "index_template.html")
SCENES = os.path.join(HERE, "scenes_2027.js")
# derive scenes_2027.js from scenes_teencheck.js if it is not in the repo yet
if not os.path.exists(SCENES):
    import subprocess
    subprocess.run([sys.executable, os.path.join(HERE, "make_scenes_2027.py")], check=True)
OUT = os.path.join(HERE, "index.html")
TL_IN = os.path.join(HERE, "..", "voice", "timeline_new.json")
TL_OUT = os.path.join(HERE, "..", "voice", "timeline2.json")

if not os.path.exists(TPL):
    print("FAIL: index_template.html missing"); sys.exit(1)
if not os.path.exists(TL_IN):
    print("FAIL: voice/timeline_new.json missing (run mkvo_new.py first)"); sys.exit(1)

tpl = open(TPL, encoding="utf-8").read()

# --- apply the scene set ------------------------------------------------
if os.path.exists(SCENES):
    scenes = open(SCENES, encoding="utf-8").read()
    a = tpl.find("const S1=mk(")
    b = tpl.find("const S=[S1")
    if a == -1 or b == -1 or b < a:
        print("FAIL: scene region not found in template"); sys.exit(1)
    tpl = tpl[:a] + scenes + tpl[b:]
    print("applied scenes_2027.js")

# --- scene-time remap: old hardcoded timings -> new cue timings --------
if "function mapT(" not in tpl:
    old = "const OLD=[0,2.54,7.72,10.10,13.36,18.06,21.80,26.42,30.04,33.5];\n" \
          "function mapT(t){\n" \
          "  for(let i=0;i<9;i++){\n" \
          "    const ns=CUES[i].s, ne=(i<8?CUES[i+1].s:DUR);\n" \
          "    if(t<ne||i===8){\n" \
          "      const od=OLD[i+1]-OLD[i], nd=Math.max(ne-ns,0.001);\n" \
          "      return OLD[i]+(t-ns)*(od/nd);\n" \
          "    }\n" \
          "  }\n" \
          "  return t;\n" \
          "}\n"
    tpl = tpl.replace("function seek(t){", old + "function seek(t){", 1)
    vis = "  for(let i=0;i<9;i++){const w=WIN[i];S[i].style.opacity=(t>=w.s&&t<w.e)?1:0;S[i].style.visibility=(t>=w.s&&t<w.e)?'visible':'hidden';}\n"
    if vis in tpl:
        tpl = tpl.replace(vis, vis + "  t = mapT(t);\n", 1)
    print("inserted mapT")

tl = json.load(open(TL_IN, encoding="utf-8"))
DUR = tl["total"]
cues = tl["cues"]

starts = [c["start"] for c in cues]
shots = []
for i in range(9):
    s = starts[i] - 0.10 if i > 0 else 0.0
    e = starts[i + 1] - 0.10 if i < 8 else DUR
    shots.append((round(max(s, 0.0), 3), round(e, 3)))

cues_js = ",\n".join(
    " {n:'L%02d',s:%.3f,e:%.3f,t:'%s'}" % (c["i"], c["start"], c["end"], c["text"])
    for c in cues)
shots_js = ",\n".join(
    " {s:%.3f,e:%.3f}" % (s, e) for s, e in shots)

out = tpl.replace("__DUR__", "%.3f" % DUR)
out = out.replace("__CUES_JSON__", "[\n" + cues_js + "\n]")
out = out.replace("__SHOTS_JSON__", "[\n" + shots_js + "\n]")

if "__DUR__" in out or "__CUES_JSON__" in out or "__SHOTS_JSON__" in out:
    print("FAIL: template placeholder not replaced"); sys.exit(1)

open(OUT, "w", encoding="utf-8").write(out)
json.dump({"cues": cues, "total": DUR}, open(TL_OUT, "w"), ensure_ascii=False, indent=1)

print("wrote %s  DUR=%.3f" % (OUT, DUR))
for i, (s, e) in enumerate(shots):
    print("  S%d %7.3f -> %7.3f" % (i + 1, s, e))
