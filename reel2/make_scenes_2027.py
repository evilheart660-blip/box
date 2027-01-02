#!/usr/bin/env python3
"""make_scenes_2027.py - derive reel2/scenes_2027.js from scenes_teencheck.js.

Concept: "2027 AI: OUT vs IN" (New Year ins/outs format).
"""
import os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "scenes_teencheck.js")
DST = os.path.join(HERE, "scenes_2027.js")

REPS = [
 ("<span>\u091a\u0947</span><span>\u0915</span><span>&nbsp;</span><span>\u0969</span>",
  "<span>\u0968</span><span>\u0966</span><span>\u0968</span><span>\u096d</span>"),
 ("\u090f\u091c\u0947\u0902\u091f \u0915\u093e \u091c\u0935\u093e\u092c \u0906\u092f\u093e? \u0905\u092c \u0924\u0940\u0928 \u091a\u0947\u0915 \u0915\u0930\u094b\u0964",
  "2027 \u092e\u0947\u0902 AI: \u092f\u0947 \u0906\u0909\u091f, \u092f\u0947 \u0907\u0928\u0964"),
 ("<em>\u0938\u094b\u0930\u094d\u0938</em> \u092e\u093e\u0901\u0917\u094b\u0964",
  "<em>\u0906\u0909\u091f</em>: \u0926\u0938 \u091f\u0942\u0932\u094d\u0938 \u091f\u094d\u0930\u093e\u092f \u0915\u0930\u0928\u093e\u0964"),
 ("\u092c\u093f\u0928\u093e \u0938\u094b\u0930\u094d\u0938 \u091c\u0935\u093e\u092c \u0905\u0902\u0926\u093e\u091c\u093c\u093e \u0939\u0948\u0964",
  "\u0907\u0928: \u090f\u0915 \u0935\u0930\u094d\u0915\u092b\u093c\u094d\u0932\u094b \u091c\u094b \u0930\u094b\u091c\u093c \u091a\u0932\u0947\u0964"),
 ("CHECK 1", "OUT"),
 ("<code>source?</code>", "<code>one workflow</code>"),
 ('<div class="s3-cap">\u0938\u094b\u0930\u094d\u0938 \u092e\u093e\u0901\u0917\u094b\u0964</div>',
  '<div class="s3-cap">\u0907\u0928: \u090f\u0915 \u0935\u0930\u094d\u0915\u092b\u093c\u094d\u0932\u094b \u091c\u094b \u0930\u094b\u091c\u093c \u091a\u0932\u0947\u0964</div>'),
 ("<span>claim</span>", "<span>prompt 1</span>"),
 ("<span>no source</span>", "<span>prompt 2</span>"),
 ("<span>link</span>", "<span>prompt 3</span>"),
 ('<div class="s5-tag">GUESS</div>', '<div class="s5-tag">TOOLS</div>'),
 ('<div class="s6-err">one case you know</div>', '<div class="s6-err">just ask</div>'),
 ("\u090f\u0915 \u0915\u0947\u0938, \u091c\u094b \u0924\u0941\u092e \u0916\u0941\u0926 \u091c\u093e\u0928\u0924\u0947 \u0939\u094b\u0964",
  "\u0906\u0909\u091f: AI \u0938\u0947 \u092c\u0938 \u092a\u0942\u091b\u0928\u093e\u0964"),
 ("\u2713 pass", "\u2713 ask"),
 ('<div class="s6-lbl">2</div>', '<div class="s6-lbl">OUT</div>'),
 ('<div class="s7-hd">PROOF</div>', '<div class="s7-hd">IN</div>'),
 ('<span class="s7-name">\u092b\u093c\u093e\u0907\u0932</span>', '<span class="s7-name">\u0907\u0928\u092a\u0941\u091f</span>'),
 ('<span class="s7-name">\u0932\u093f\u0902\u0915</span>', '<span class="s7-name">\u0906\u0909\u091f\u092a\u0941\u091f</span>'),
 ('<span class="s7-name">\u0928\u0902\u092c\u0930</span>', '<span class="s7-name">\u0936\u0930\u094d\u0924</span>'),
 ('<div class="s8-url">agent.run</div>', '<div class="s8-url">2027.run</div>'),
 ("Proof<br>not output.", "One<br>task."),
 ("file \u00b7 link \u00b7 number", "input \u00b7 output \u00b7 rule"),
 ("\u0907\u0938\u0932\u093f\u090f \u091c\u0935\u093e\u092c \u092a\u0930 \u092d\u0930\u094b\u0938\u093e \u0928\u0939\u0940\u0902, \u091a\u0947\u0915 \u092a\u0930\u0964",
  "\u0907\u0938\u0932\u093f\u090f 2027 \u092e\u0947\u0902 \u091f\u0942\u0932\u094d\u0938 \u092e\u0924 \u091c\u092e\u093e \u0915\u0930\u094b, \u090f\u0915 \u0915\u093e\u092e \u091a\u0932\u093e\u0913\u0964"),
 ("<span>\u091a\u0947</span><span>\u0915</span>",
  "<span>\u0968</span><span>\u0966</span><span>\u0968</span><span>\u096d</span>"),
 ("\u0915\u092e\u0947\u0902\u091f \u0915\u0930\u094b \u091a\u0947\u0915\u0964 \u0905\u092a\u0928\u093e \u0924\u0930\u0940\u0915\u093e \u0928\u0940\u091a\u0947 \u0932\u093f\u0916\u094b\u0964",
  "\u0915\u092e\u0947\u0902\u091f \u0915\u0930\u094b 2027\u0964 \u0905\u092a\u0928\u093e \u090f\u0915 \u0906\u0909\u091f \u0928\u0940\u091a\u0947 \u0932\u093f\u0916\u094b\u0964"),
 ("<span>CHECK</span>", "<span>2027</span>"),
 ('<div class="s4-cap">\u0907\u0928: \u090f\u0915 \u0935\u0930\u094d\u0915\u092b\u093c\u094d\u0932\u094b \u091c\u094b \u0930\u094b\u091c\u093c \u091a\u0932\u0947\u0964</div>',
  '<div class="s4-cap">\u0906\u0909\u091f: \u092a\u094d\u0930\u0949\u092e\u094d\u092a\u094d\u091f \u0938\u0947\u0935 \u0915\u0930\u0928\u093e\u0964</div>'),
 ("<div class=\"s5-big\">Test<br>it.</div>", "<div class=\"s5-big\">One<br>task.</div>"),
 ('<span class="s5-plbl">run test</span>', '<span class="s5-plbl">weekly</span>'),
 ('<div class="s5-tag">CHECK 2</div>', '<div class="s5-tag">WORKFLOW</div>'),
 ('<div class="s5-cap">\u091b\u094b\u091f\u093e \u091f\u0947\u0938\u094d\u091f \u0926\u094b\u0964</div>',
  '<div class="s5-cap">\u0907\u0928: \u090f\u0915 \u091f\u093e\u0938\u094d\u0915 \u091c\u094b \u0939\u0930 \u0939\u092b\u093c\u094d\u0924\u0947 \u0926\u094b\u0939\u0930\u093e\u090f\u0964</div>'),
 ('<div class="s7-cap">\u0906\u0909\u091f\u092a\u0941\u091f \u0928\u0939\u0940\u0902, \u092a\u094d\u0930\u0942\u092b\u093c \u0926\u0947\u0916\u094b\u0964</div><div class="s7-sub">\u092b\u093c\u093e\u0907\u0932, \u0932\u093f\u0902\u0915, \u0928\u0902\u092c\u0930\u0964</div>',
  '<div class="s7-cap">\u0907\u0928: AI \u0915\u094b \u092a\u0942\u0930\u093e \u0915\u093e\u092e \u0926\u0947\u0928\u093e \u2014 \u0907\u0928\u092a\u0941\u091f, \u0906\u0909\u091f\u092a\u0941\u091f, \u0936\u0930\u094d\u0924\u0964</div>'),
 ('<div class="s7-total"><b>3</b><span>checks</span></div>',
  '<div class="s7-total"><b>3</b><span>parts</span></div>'),
]

s = open(SRC, encoding="utf-8").read()
miss = []
for a, b in REPS:
    if a not in s:
        miss.append(a[:50])
    s = s.replace(a, b)
if miss:
    print("MISS:", miss)
    sys.exit(1)
open(DST, "w", encoding="utf-8").write(s)
print("wrote scenes_2027.js", len(s))
