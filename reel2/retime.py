import json, re, sys
P = "/data/data/com.termux/files/home/.hermes/cache/scratch/boxrepo/reel2/index.html"
s = open(P, encoding="utf-8").read()

T = json.load(open("/data/data/com.termux/files/home/.hermes/cache/scratch/boxrepo/voice/timeline2.json"))
cues, total = T["cues"], T["total"]

# 1) DUR
old_dur = "const DUR = 39.052;"
assert s.count(old_dur) == 1
s = s.replace(old_dur, f"const DUR = {total:.3f};")

# 2) CUES block
cue_lines = "".join(
    f" {{n:'L{c['i']:02d}',s:{c['start']:.3f},e:{c['end']:.3f},t:'{c['text']}'}},\n"
    for c in cues[:-1])
cue_lines += f" {{n:'L{cues[-1]['i']:02d}',s:{cues[-1]['start']:.3f},e:{cues[-1]['end']:.3f},t:'{cues[-1]['text']}'}}\n"
new_cues = "const CUES = [\n" + cue_lines + "];"
s = re.sub(r"const CUES = \[.*?\n\];", new_cues, s, count=1, flags=re.S)

# 3) scene spans — each scene ends where the next begins
spans = []
for i, c in enumerate(cues):
    s0 = 0.140 if i == 0 else c["start"]
    s1 = cues[i+1]["start"] if i+1 < len(cues) else total
    spans.append(f"{{el:S{i+1},s:{s0:.3f},e:{s1:.3f}}}")
new_scn = " " + ",".join(spans[:3]) + ",\n " + ",".join(spans[3:6]) + ",\n " + ",".join(spans[6:])
s = re.sub(r" \{el:S1,s:.*?\}\n\];", new_scn + "\n];", s, count=1, flags=re.S)

open(P, "w", encoding="utf-8").write(s)

# report
print(f"DUR -> {total:.3f}")
for i, c in enumerate(cues):
    print(f"  L{c['i']:02d} {c['start']:6.3f}-{c['end']:6.3f}")
