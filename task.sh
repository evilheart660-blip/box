set -uo pipefail
echo "=== omh wheel: what does it actually install? ==="
cd /tmp && npm pack oh-my-hermes --silent >/dev/null 2>&1
tar xzf /tmp/oh-my-hermes-*.tgz -C /tmp
W=$(ls /tmp/package/vendor/*.whl | head -1); echo "whl=$W"
python3 - <<'PY'
import zipfile
z=zipfile.ZipFile([__import__('glob').glob('/tmp/package/vendor/*.whl')[0]][0])
n=z.namelist(); print("entries:",len(n))
for pat in ['plugin','entry_points','SKILL.md','hermes_plugin','.yaml']:
    hits=[x for x in n if pat.lower() in x.lower()]
    print(f"--{pat}: {len(hits)}")
    for h in hits[:6]: print("   ",h)
for x in n:
    if x.endswith('entry_points.txt'): print(z.read(x).decode()[:800])
PY
echo
echo "=== install caliper + smoke test ==="
pip3 install --quiet caliper-eval==0.25.0 2>&1 | tail -3
python3 -c "import caliper,os;print('caliper ok', os.path.dirname(caliper.__file__))"
which caliper; caliper --version 2>&1 | head -3
caliper --help 2>&1 | head -25
echo
echo "=== caliper hermes harness source ==="
sed -n '1,40p' $(python3 -c "import caliper,os;print(os.path.dirname(caliper.__file__))")/harness/hermes.py
