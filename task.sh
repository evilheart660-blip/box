set -uo pipefail
cd /tmp
echo "=== omh wheel contents (top) ==="
python3 -c "
import zipfile
z=zipfile.ZipFile('/tmp/oh-my-hermes-5.0.3.tgz') if False else None
" 2>/dev/null
tar xzf /tmp/oh-my-hermes-5.0.3.tgz -C /tmp
W=/tmp/package/vendor/oh_my_hermes-5.0.3-py3-none-any.whl
python3 - <<'PY'
import zipfile
z=zipfile.ZipFile('/tmp/package/vendor/oh_my_hermes-5.0.3-py3-none-any.whl')
names=z.namelist()
print("total entries:",len(names))
for pat in ['plugin','hermes','SKILL.md','skills/','entry_points','.json']:
    hits=[n for n in names if pat.lower() in n.lower()]
    print(f"--- {pat}: {len(hits)}")
    for h in hits[:8]: print("   ",h)
print("=== entry_points.txt ===")
for n in names:
    if n.endswith('entry_points.txt'):
        print(z.read(n).decode()[:600])
PY
echo
echo "=== caliper: hermes adapter present? ==="
pip3 download --no-deps --quiet -d /tmp/cal caliper-eval==0.25.0 2>&1|tail -2
ls /tmp/cal
python3 - <<'PY'
import zipfile,glob
f=glob.glob('/tmp/cal/*.whl')[0]
z=zipfile.ZipFile(f); names=z.namelist()
print("entries:",len(names))
for n in names:
    if 'hermes' in n.lower(): print("  ",n)
PY
