#!/usr/bin/env python3
"""
build_fonts.py — rewrite the two @font-face blocks in t1/t2/t3.html to embed
WOFF2 -> TTF converted, base64 data URIs.

Why: Chromium in this headless image rejects the woff2 payloads ("A network
error occurred" == font load error, present even over http and with data URIs).
Converting to plain TTF sidesteps the woff2/brotli decode path entirely.

Run inside the sandbox (needs: pip install fonttools brotli).
"""
import base64
import pathlib
import re
import sys

try:
    from fontTools.ttLib import TTFont
except ImportError:
    print("FATAL fontTools missing")
    sys.exit(1)

ROOT = pathlib.Path(__file__).resolve().parent
FONTS = ROOT / "fonts"
TAGS = ("t1", "t2", "t3")


def woff2_to_ttf_b64(src: pathlib.Path) -> str:
    f = TTFont(str(src))
    f.flavor = None                      # drop woff2 container -> plain sfnt
    tmp = ROOT / (src.stem + ".conv.ttf")
    f.save(str(tmp))
    raw = tmp.read_bytes()
    tmp.unlink()
    print(f"  {src.name} {src.stat().st_size}B -> ttf {len(raw)}B")
    return base64.b64encode(raw).decode()


def face(family: str, b64: str) -> str:
    return (f"@font-face{{font-family:'{family}';"
            f"src:url(data:font/ttf;base64,{b64}) format('truetype');"
            f"font-weight:100 900;font-style:normal;font-display:block;}}")


def main() -> int:
    pairs = []
    for src, fam in ((FONTS / "inter-var.woff2", "Inter"),
                     (FONTS / "deva-var.woff2", "NotoDeva")):
        if not src.exists():
            print("FATAL missing", src)
            return 1
        print(f"converting {fam}")
        pairs.append((fam, woff2_to_ttf_b64(src)))

    for tag in TAGS:
        p = ROOT / f"{tag}.html"
        s = p.read_text()
        for fam, b64 in pairs:
            new = face(fam, b64)
            # replace whichever existing declaration this family has
            s, n = re.subn(
                r"@font-face\{font-family:'" + fam + r"';src:[^}]*\}",
                new, s, count=1)
            if n == 0:
                print(f"  {tag}: no existing {fam} face, injecting into <style>")
                s = s.replace("<style>", "<style>\n" + new, 1)
        p.write_text(s)
        print(f"  {tag}: ttf-faces="
              f"{s.count('data:font/ttf;base64')} woff2-faces="
              f"{s.count('data:font/woff2;base64')} size={len(s)}")
    print("BUILD_FONTS_OK")
    return 0


if __name__ == "__main__":
    sys.exit(main())
