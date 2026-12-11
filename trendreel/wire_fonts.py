#!/usr/bin/env python3
"""
wire_fonts.py — use the maintained @fontsource packages instead of hand-rolling
font conversion.

@fontsource/inter and @fontsource/noto-sans-devanagari ship official Google Fonts
subsets as plain .woff2 (OFL-1.1). We point @font-face at those files directly and
serve everything over http, so Chromium never takes the woff2-from-data-URI path
that was failing with "A network error occurred".

Run inside the sandbox AFTER `npm i @fontsource/inter @fontsource/noto-sans-devanagari`.
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent
NM = ROOT / "node_modules" / "@fontsource"
OUT = ROOT / "fonts"
TAGS = ("t1", "t2", "t3")
WEIGHTS = (400, 700, 900)

# (package dir, css family name, subsets in preference order, family alias in our HTML)
WANTED = [
    ("inter", "Inter", ["latin", "latin-ext"], "Inter"),
    ("noto-sans-devanagari", "NotoDeva", ["devanagari", "latin"], "NotoDeva"),
]


def pick(pkg_dir: pathlib.Path, subset: str, weight: int):
    """Find the shipped woff2 for this subset/weight, allowing near-misses."""
    files = sorted(pkg_dir.glob("files/*.woff2"))
    for w in (weight, 400, 700):
        exact = [f for f in files
                 if f"-{subset}-{w}-normal.woff2" in f.name]
        if exact:
            return exact[0]
    return None


def main() -> int:
    if not NM.exists():
        print("FATAL node_modules/@fontsource missing — npm i first")
        return 1

    OUT.mkdir(exist_ok=True)
    css_lines = []
    problems = []

    for pkg, family, subsets, alias in WANTED:
        pdir = NM / pkg
        if not pdir.exists():
            problems.append(f"package missing: @fontsource/{pkg}")
            continue
        print(f"-- {family} from @fontsource/{pkg}")
        for weight in WEIGHTS:
            found = None
            for subset in subsets:
                found = pick(pdir, subset, weight)
                if found:
                    break
            if not found:
                problems.append(f"{family} {weight}: no woff2 found")
                print(f"   {weight}: MISSING")
                continue
            rel = f"fs/{found.name}"
            dest = OUT / "fs" / found.name
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(found.read_bytes())
            css_lines.append(
                f"@font-face{{font-family:'{alias}';font-weight:{weight};"
                f"font-style:normal;font-display:block;"
                f"src:url('{rel}') format('woff2');}}")
            print(f"   {weight}: {found.name} ({dest.stat().st_size}B)")

    if problems:
        print("PROBLEMS:", *problems, sep="\n  ")
    if not css_lines:
        print("FATAL no font faces produced")
        return 1

    css = "\n".join(css_lines) + "\n"
    (OUT / "fs.css").write_text(css)
    print(f"WROTE fonts/fs.css ({len(css)}B, {len(css_lines)} faces)")

    link = '<link rel="stylesheet" href="fonts/fs.css">'
    for tag in TAGS:
        p = ROOT / f"{tag}.html"
        s = p.read_text()
        # rip out every inline @font-face (the giant base64 blobs)
        s2 = re.sub(r"@font-face\{[^}]*\}", "", s)
        if link not in s2:
            s2 = s2.replace("</head>", link + "\n</head>", 1)
        p.write_text(s2)
        print(f"   {tag}: inline_faces_left={s2.count('@font-face')} "
              f"has_link={link in s2} size={len(s)}->{len(s2)}")

    print("WIRE_FONTS_OK")
    return 0


if __name__ == "__main__":
    sys.exit(main())
