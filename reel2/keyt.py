#!/usr/bin/env python3
# targeted verification: render only chosen timestamps
import re, sys, shutil, os
D = os.path.dirname(os.path.abspath(__file__))
p = os.path.join(D, 'render.mjs')
s = open(p).read()
ts = sys.argv[1] if len(sys.argv) > 1 else '13.4'
new = f"const KEY_T = [{ts}];"
s = re.sub(r'const KEY_T = \[[^\]]*\];', new, s)
open(p, 'w').write(s)
print('KEY_T ->', new)
