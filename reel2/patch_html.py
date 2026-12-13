#!/usr/bin/env python3
"""patch_html.py - rewrite reel2/index.html scenes + timing from voice/timeline_new.json.

Keeps the visual system (CSS, liveAt engine, camera, ghost numeral) and swaps only
DUR, CUES, the 9 scene bodies, SHOTS, WARP and the per-scene animation anchors.
Run AFTER mkvo_new.py so the timeline exists.
"""
import re, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
HTML = os.path.join(HERE, "index.html")
TL = os.path.join(HERE, "..", "voice", "timeline_new.json")

src = open(HTML, encoding="utf-8").read()
tl = json.load(open(TL, encoding="utf-8"))
DUR = tl["total"]

cues_js = ",\n".join(
    " {n:'L%02d',s:%.3f,e:%.3f,t:'%s'}" % (c["i"], c["start"], c["end"], c["text"])
    for c in tl["cues"])
new_head = "const DUR = %.3f;\nconst CUES = [\n%s\n];" % (DUR, cues_js)
src, n = re.subn(r"const DUR = [0-9.]+;\nconst CUES = \[[\s\S]*?\n\];", new_head, src, count=1)
if n != 1:
    print("FAIL: DUR/CUES block not found"); sys.exit(1)

src = src.replace("THIS IS HOW AN APP IS BUILT", "5 STAGES OF USING AN AI AGENT")

SCENES = {}
SCENES["S1"] = '''  <svg class="s1-svg" viewBox="0 0 1080 1920">
    <circle class="s1-arc" cx="828" cy="748" r="436" fill="none" stroke="#0A0A0A" stroke-width="3"/>
  </svg>
  <div class="s1-dot"></div>
  <div class="s1-hd dev">\u092a\u093e\u0901\u091a \u0938\u094d\u091f\u0947\u091c</div>
  <div class="s1-sub dev">\u090f\u0906\u0908 \u090f\u091c\u0947\u0902\u091f \u0907\u0938\u094d\u0924\u0947\u092e\u093e\u0932 \u0915\u0930\u0928\u0947 \u0915\u0947<br>\u092a\u093e\u0901\u091a \u0938\u094d\u091f\u0947\u091c \u0939\u094b\u0924\u0947 \u0939\u0948\u0902\u0964</div>
'''
SCENES["S2"] = '''  <div class="s2-paper"><div class="s2-lines"></div><div class="s2-x">\u2715</div></div>
  <div class="s2-dev"><div class="s2-devbar"></div><div class="s2-devbody"></div></div>
  <div class="s2-txt dev"><span class="s2-a">\u092a\u0939\u0932\u093e \u0938\u094d\u091f\u0947\u091c\u0964</span><br><span class="s2-b">\u092f\u0947 \u0938\u092c \u0915\u0930 \u0926\u0947\u0917\u093e\u0964</span></div>
'''
SCENES["S3"] = '''  <div class="s3-sheet">
    <div class="s3-name">untitled<span class="s3-ext">.tsx</span></div>
    <div class="s3-gut"><span>1</span><br><span>2</span><br><span>3</span></div>
    <div class="s3-caret"></div>
    <div class="s3-bytes">0 bytes</div>
    <div class="s3-tag">EMPTY FILE</div>
  </div>
  <div class="s3-txt dev">\u0926\u0942\u0938\u0930\u093e\u0964<br>\u092f\u0947 \u0915\u0941\u091b \u0928\u0939\u0940\u0902 \u0915\u0930 \u0930\u0939\u093e\u0964</div>
'''
SCENES["S4"] = '''  <div class="s4-btn"><span class="s4-lbl">Run</span></div>
  <div class="s4-out"><span class="s4-num">0</span></div>
  <div class="s4-txt dev">\u0924\u0940\u0938\u0930\u093e\u0964 \u092a\u094d\u0930\u0949\u092e\u094d\u092a\u094d\u091f<br><span class="s4-em">\u0920\u0940\u0915</span> \u0915\u0930\u0928\u093e \u092a\u0921\u093c\u0947\u0917\u093e\u0964</div>
'''
SCENES["S5"] = '''  <div class="s5-raw">
    <div class="s5-rt">RAW</div>
    <div class="s5-rl"></div><div class="s5-rl"></div><div class="s5-rl"></div>
    <div class="s5-rbtn">submit</div>
  </div>
  <div class="s5-pretty">
    <div class="s5-pt">STYLED</div>
    <div class="s5-ph">Works first.</div>
    <div class="s5-ps">Then pretty.</div>
    <div class="s5-pbtn"><span class="s5-plbl">ship it</span></div>
    <div class="s5-rip"></div>
  </div>
  <div class="s5-wipe"></div>
  <div class="s5-txt dev">\u091a\u094c\u0925\u093e\u0964<br><span class="s5-em">\u0905\u0930\u0947, \u091a\u0932 \u0917\u092f\u093e\u0964</span></div>
'''
SCENES["S6"] = '''  <div class="s6-code">
    <div class="s6-ln"><span class="s6-g">14</span><span class="s6-c">const user = <b>null</b>;</span></div>
    <div class="s6-ln"><span class="s6-g">15</span><span class="s6-c"><b>return</b> user.name;</span></div>
    <div class="s6-ln s6-bad"><span class="s6-g">16</span><span class="s6-c">user.<b class="s6-u">profile</b>.id</span></div>
  </div>
  <div class="s6-scan"></div>
  <div class="s6-txt dev">\u092a\u093e\u0901\u091a\u0935\u093e\u0901\u0964<br><span class="s6-em">\u0905\u092c \u0907\u0938\u0915\u0947 \u092c\u093f\u0928\u093e \u0928\u0939\u0940\u0902 \u091a\u0932\u0947\u0917\u093e\u0964</span></div>
'''
SCENES["S7"] = '''  <div class="s7-count"><span class="s7-n">0</span><span class="s7-d">/24</span></div>
  <div class="s7-bar"><div class="s7-fill"></div></div>
  <div class="s7-row"><span class="s7-ck">\u2713</span><span class="s7-t">24 passing</span></div>
  <div class="s7-txt dev">\u090f\u091c\u0947\u0902\u091f \u0916\u0930\u093e\u092c \u0928\u0939\u0940\u0902 \u0925\u093e\u0964<br><span class="s7-em">\u091f\u093e\u0938\u094d\u0915 \u091b\u094b\u091f\u093e \u0915\u0930\u0928\u093e \u0925\u093e\u0964</span></div>
'''
SCENES["S8"] = '''  <div class="s8-dev">
    <div class="s8-top"><span>app.preview</span></div>
    <div class="s8-skel"><div class="s8-sk"></div><div class="s8-sk"></div><div class="s8-sk"></div></div>
  </div>
  <div class="s8-txt dev">\u090f\u0915 \u092c\u0921\u093c\u093e \u0915\u093e\u092e\u0964<br><span class="s8-em">\u092a\u093e\u0901\u091a \u091b\u094b\u091f\u0947 \u0938\u094d\u091f\u0947\u092a\u0964</span></div>
'''
SCENES["S9"] = '''  <div class="s9-wrap">
    <div class="s9-word">
      <span>S</span><span>T</span><span>A</span><span>G</span><span class="s9-g">E</span>
    </div>
    <div class="s9-rule"></div>
    <div class="s9-txt dev">\u0915\u092e\u0947\u0902\u091f \u0915\u0930\u094b \u0938\u094d\u091f\u0947\u091c\u0964<br><span class="s9-em">\u0905\u092a\u0928\u093e \u0938\u094d\u091f\u0947\u091c \u092c\u0924\u093e\u0913\u0964</span></div>
  </div>
'''

for name, body in SCENES.items():
    pat = re.compile(r"(const " + name + r"=mk\('s\d',`\n)[\s\S]*?(`\);)")
    src, n = pat.subn(lambda m: m.group(1) + body + m.group(2), src, count=1)
    if n != 1:
        print("FAIL scene " + name); sys.exit(1)

starts = [c["start"] for c in tl["cues"]]
shots = []
for i in range(9):
    s = starts[i] - 0.14 if i > 0 else starts[0]
    e = starts[i + 1] - 0.14 if i < 8 else DUR
    shots.append((round(s, 3), round(e, 3)))

shots_js = ",\n".join(
    " {el:S%d,s:%.3f,e:%.3f}" % (i + 1, s, e) for i, (s, e) in enumerate(shots))
src, n = re.subn(r"const SHOTS=\[[\s\S]*?\n\];",
                 "const SHOTS=[\n" + shots_js + "\n];", src, count=1)
if n != 1:
    print("FAIL: SHOTS block"); sys.exit(1)

OLD = [(0.180, 4.040), (4.040, 7.708), (7.708, 10.776), (10.776, 15.956),
       (15.956, 20.344), (20.344, 25.236), (25.236, 28.808), (28.808, 34.012),
       (34.012, 39.052)]
warp = ["  [%.3f,%.3f,%.3f,%.3f]" % (o0, o1, shots[i][0], shots[i][1])
        for i, (o0, o1) in enumerate(OLD)]
src, n = re.subn(r"const WARP=\[[\s\S]*?\n\];",
                 "const WARP=[\n" + ",\n".join(warp) + "\n];", src, count=1)
if n != 1:
    print("FAIL: WARP block"); sys.exit(1)

ANCH = {"S2": 4.040, "S3": 7.708, "S4": 10.776, "S5": 15.956, "S6": 20.344,
        "S7": 25.236, "S8": 28.808, "S9": 34.012}
for name, old in ANCH.items():
    idx = int(name[1]) - 1
    new = shots[idx][0]
    if ("const s=%s;" % old) not in src:
        print("FAIL anchor " + name); sys.exit(1)
    src = src.replace("const s=%s;" % old, "const s=%.3f;" % new, 1)

open(HTML, "w", encoding="utf-8").write(src)
print("patched %s  DUR=%s" % (HTML, DUR))
for i, (s, e) in enumerate(shots):
    print("  S%d %7.3f -> %7.3f" % (i + 1, s, e))
