#!/usr/bin/env python3
"""
wire_fonts.py — pull official static-weight woff2 files from the @fontsource
packages (fontsource/fontsource, ~6.3k stars, OFL-1.1) and wire them into
t1/t2/t3.html as a normal <link>ed stylesheet.

Why plain files and not base64 data-URIs: data-URI + variable-weight faces made
Chromium report "A network error occurred" and every face ended up status=error.
Static per-weight .woff2 served over http is the boring path that actually loads.

No npm needed - files come straight off jsDelivr's CDN mirror of the package.
Run inside the sandbox (needs curl).
"""
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent
OUT = ROOT / "fonts" / "fs"
TAGS = ("t1", "t2", "t3", "t4")

CDN = "https://cdn.jsdelivr.net/npm"
FILES = [
    ("@fontsource/inter@5.3.1", "inter-latin-300-normal.woff2", "Inter", 300),
    ("@fontsource/inter@5.3.1", "inter-latin-400-normal.woff2", "Inter", 400),
    ("@fontsource/inter@5.3.1", "inter-latin-500-normal.woff2", "Inter", 500),
    ("@fontsource/inter@5.3.1", "inter-latin-700-normal.woff2", "Inter", 700),
    ("@fontsource/inter@5.3.1", "inter-latin-900-normal.woff2", "Inter", 900),
    ("@fontsource/noto-sans-devanagari@5.3.2",
     "noto-sans-devanagari-devanagari-400-normal.woff2", "NotoDeva", 400),
    ("@fontsource/noto-sans-devanagari@5.3.2",
     "noto-sans-devanagari-devanagari-700-normal.woff2", "NotoDeva", 700),
]


def fetch(pkg, name, dest):
    url = "%s/%s/files/%s" % (CDN, pkg, name)
    subprocess.run(["curl", "-sfL", "--max-time", "60", "-o", str(dest), url],
                   check=True)
    return dest.stat().st_size


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    faces, bad = [], []
    for pkg, name, alias, weight in FILES:
        dest = OUT / name
        try:
            size = fetch(pkg, name, dest)
        except subprocess.CalledProcessError:
            bad.append(name)
            print("  MISS " + name)
            continue
        sig = dest.read_bytes()[:4]
        ok = sig == b"wOF2"
        print("  %s %d: %s %dB sig=%r %s" %
              (alias, weight, name, size, sig, "OK" if ok else "BAD"))
        if not ok:
            bad.append(name)
            continue
        faces.append(
            "@font-face{font-family:'%s';font-weight:%d;font-style:normal;"
            "font-display:block;src:url('fs/%s') format('woff2');}"
            % (alias, weight, name))

    if bad:
        print("BAD_FILES: " + ", ".join(bad))
    if len(faces) < 6:
        print("FATAL not enough faces")
        return 1

    css = "\n".join(faces) + "\n"
    (ROOT / "fonts" / "fs.css").write_text(css)
    print("FS_CSS=%d faces" % len(faces))

    link = '<link rel="stylesheet" href="fonts/fs.css">'
    for tag in TAGS:
        p = ROOT / (tag + ".html")
        s = p.read_text()
        before = len(s)
        s = re.sub(r"@font-face\s*\{[^}]*\}\s*", "", s)
        if link not in s:
            s = s.replace("</style></head>", "</style>\n" + link + "\n</head>", 1)
            if link not in s:
                s = s.replace("</head>", link + "\n</head>", 1)
        p.write_text(s)
        print("  %s: inline_faces=%d linked=%s %d->%dB" %
              (tag, s.count("@font-face"), link in s, before, len(s)))

    print("WIRE_FONTS_OK")
    return 0


if __name__ == "__main__":
    sys.exit(main())
