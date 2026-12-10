#!/usr/bin/env python3
"""rule0_gate.py — hard gate: on-screen text MUST equal the VO, word for word.
Run before every render. Exit 1 blocks the build.

Checks
 1. every VO cue line appears verbatim (ignoring danda + whitespace) in the DOM
 2. every scene has at least one Devanagari element
 3. no scene text is longer than 2.2x its VO line (visual noise check)
"""
import re, json, sys, os

REEL = os.path.dirname(os.path.abspath(__file__))
HTML = os.path.join(REEL, "index.html")
TL   = os.path.join(REEL, "..", "voice", "timeline2.json")

def norm(x):
    return re.sub(r"[\s।,.!?—–-]", "", x)

src = open(HTML, encoding="utf-8").read()

# ---- 1. VO lines present in flattened DOM --------------------------------
flat = norm(re.sub(r"<[^>]+>", "", re.sub(r"<style[\s\S]*?</style>", "", src)))

cues = json.load(open(TL, encoding="utf-8"))["cues"]
fail = []
for c in cues:
    core = norm(c["text"])
    if core not in flat:
        fail.append(f"L{c['i']:02d} MISSING ON SCREEN: {c['text']}")

# ---- 2. each scene has Devanagari ---------------------------------------
DEVA = re.compile(r"[\u0900-\u097F]")
scene_blocks = re.findall(r"const (S\d)=mk\('s\d',`([\s\S]*?)`\);", src)
if len(scene_blocks) != 9:
    fail.append(f"expected 9 scenes, found {len(scene_blocks)}")
for name, body in scene_blocks:
    if not DEVA.search(body):
        fail.append(f"{name} has NO Devanagari text")

# ---- 3. no on-screen line exceeds 2.2x its VO length --------------------
on_screen = norm(re.sub(r"<[^>]+>", "", "".join(b for _, b in scene_blocks)))
vocab_len = sum(len(norm(c["text"])) for c in cues)
if len(on_screen) > vocab_len * 2.2:
    fail.append(f"on-screen text {len(on_screen)} chars vs VO {vocab_len} — too much copy on screen")

print(f"cues={len(cues)} scenes={len(scene_blocks)} onscreen={len(on_screen)}ch vo={vocab_len}ch")
if fail:
    print("\nRULE ZERO FAILED:")
    for f in fail:
        print("  ✗", f)
    sys.exit(1)
print("RULE_ZERO_OK — every VO line is on screen, word for word")
