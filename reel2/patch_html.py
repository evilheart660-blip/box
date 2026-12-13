#!/usr/bin/env python3
"""patch_html.py - build reel2/index.html from index_template.html + voice/timeline_new.json.

The repo has no index.html (only index_dark_v14.html, a different design), so the
template is the source of truth. Writes:
  reel2/index.html        - the render target
  voice/timeline2.json    - what rule0_gate.py reads
"""
import re, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
TPL = os.path.join(HERE, "index_template.html")
OUT = os.path.join(HERE, "index.html")
TL_IN = os.path.join(HERE, "..", "voice", "timeline_new.json")
TL_OUT = os.path.join(HERE, "..", "voice", "timeline2.json")

if not os.path.exists(TPL):
    print("FAIL: index_template.html missing"); sys.exit(1)
if not os.path.exists(TL_IN):
    print("FAIL: voice/timeline_new.json missing (run mkvo_new.py first)"); sys.exit(1)

tpl = open(TPL, encoding="utf-8").read()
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
