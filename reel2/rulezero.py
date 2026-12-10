import re, json, io, sys
P = "/data/data/com.termux/files/home/.hermes/cache/scratch/boxrepo/reel2/index.html"
s = open(P, encoding="utf-8").read()
orig = s

# ── Rule Zero: on-screen text == VO, word for word ──────────────────
FIX = [
  # S1: "एक ऐप" -> "हर ऐप"
  ('<div class="s1-sub dev">एक ऐप एक ख़याल से<br>शुरू होता है।</div>',
   '<div class="s1-sub dev">हर ऐप एक ख़याल से<br>शुरू होता है।</div>'),

  # S4: missing "फिर", "कुछ" -> "काम"
  ('<div class="s4-txt dev">पहला बटन। जो सच में<br>कुछ <span class="s4-em">करता</span> है।</div>',
   '<div class="s4-txt dev">फिर पहला बटन। जो सच में<br><span class="s4-em">काम</span> करता है।</div>'),

  # S6: VO says "जवाब कोड में।" (no "मिलता है")
  ('<div class="s6-txt dev">हर बग एक सवाल है।<br><span class="s6-em">जवाब कोड में मिलता है।</span></div>',
   '<div class="s6-txt dev">हर बग एक सवाल है।<br><span class="s6-em">जवाब कोड में।</span></div>'),

  # S8: "और फिर" -> "फिर", "दूसरा" -> "और"
  ('<div class="s8-txt dev">और फिर वो पल।<br><span class="s8-em">जब कोई दूसरा उसे खोलता है।</span></div>',
   '<div class="s8-txt dev">फिर वो पल।<br><span class="s8-em">जब कोई और उसे खोलता है।</span></div>'),

  # S9: drop "कभी", "हो जाता" -> "होता"
  ('<div class="s9-txt dev">कोई ऐप कभी पूरा नहीं होता।<br><span class="s9-em">बस शिप हो जाता है।</span></div>',
   '<div class="s9-txt dev">कोई ऐप पूरा नहीं होता।<br><span class="s9-em">बस शिप होता है।</span></div>'),
]
for a, b in FIX:
    if a not in s:
        print("MISS:", a[:60]); sys.exit(1)
    s = s.replace(a, b, 1)

# ── S5: had ZERO Devanagari. Add the VO line, keep the wipe visual ──
s = s.replace(
  '''  <div class="s5-wipe"></div>
`);''',
  '''  <div class="s5-wipe"></div>
  <div class="s5-txt dev">डिज़ाइन बाद में।<br><span class="s5-em">पहले चीज़ काम करे।</span></div>
`);''', 1)

s = s.replace(
  """$('.s5-wipe',S5).style.cssText='position:absolute;left:0;top:0;width:4px;height:1920px;background:#0CA100;opacity:0;z-index:5;box-shadow:0 0 34px rgba(12,161,0,.55)';""",
  """$('.s5-wipe',S5).style.cssText='position:absolute;left:0;top:0;width:4px;height:1920px;background:#0CA100;opacity:0;z-index:5;box-shadow:0 0 34px rgba(12,161,0,.55)';
$('.s5-txt',S5).style.cssText='position:absolute;left:0;right:0;bottom:196px;padding:0 62px;text-align:left;font-size:54px;font-weight:700;letter-spacing:-.028em;line-height:1.3;color:#0A0A0A;opacity:0;z-index:6;text-shadow:0 2px 0 rgba(255,255,255,.95),0 0 26px rgba(255,255,255,.95)';
$('.s5-em',S5).style.cssText='display:inline-block;margin-top:12px;color:#0CA100;font-family:NotoDeva;font-weight:300;font-size:.72em;letter-spacing:0'""", 1)

open(P, "w", encoding="utf-8").write(s)
print(f"patched {len(orig)} -> {len(s)} bytes")

# verify
bad = []
VO = [c["text"] for c in json.load(open("/data/data/com.termux/files/home/.hermes/cache/scratch/boxrepo/voice/timeline2.json"))["cues"]]
flat = re.sub(r"<[^>]+>", "", s)
for i, t in enumerate(VO, 1):
    core = re.sub(r"[।\s]", "", t)
    print(f"L{i:02d} {'OK ' if core in re.sub(r'[।\s]','',flat) else 'MISS'} {t}")
