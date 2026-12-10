import re
P = "/data/data/com.termux/files/home/.hermes/cache/scratch/boxrepo/task.sh"
s = open(P, encoding="utf-8").read()

anchor = 'echo "=== T0 ==="; date -u +%H:%M:%S'
assert s.count(anchor) == 1

gate = '''echo "=== RULE ZERO GATE ==="
python3 rule0_gate.py || { echo RULE_ZERO_FAIL; exit 8; }

''' + anchor
s = s.replace(anchor, gate, 1)

# also verify vo duration matches DUR before wasting a render
dur_gate = '''
VO_DUR=$(python3 -c "
import subprocess,re
d=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0','vo.mp3'],capture_output=True,text=True).stdout.strip())
h=open('index.html',encoding='utf-8').read()
m=re.search(r'const DUR = ([0-9.]+);',h)
print(f'{d} {float(m.group(1))}')
")
set -- $VO_DUR
python3 -c "
import sys
a,b=float('$1'),float('$2')
print(f'VO={a:.3f}s DUR={b:.3f}s')
sys.exit(0 if abs(a-b)<0.35 else 1)
" || { echo VO_DURATION_MISMATCH; exit 7; }

'''
s = s.replace('echo "=== RULE ZERO GATE ==="', dur_gate + 'echo "=== RULE ZERO GATE ==="', 1)

open(P, "w", encoding="utf-8").write(s)
print("task.sh gated")
