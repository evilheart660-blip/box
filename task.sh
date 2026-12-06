set -uo pipefail
echo "=== ENV ==="; uname -m; python3 -V; node -v; npm -v
echo
echo "=== caliper-eval pypi ==="
python3 - <<'PY'
import json,urllib.request
d=json.load(urllib.request.urlopen("https://pypi.org/pypi/caliper-eval/json"))
i=d["info"]
print("version:",i["version"],"| requires_python:",i["requires_python"],"| license:",(i["license"] or "")[:40])
print("urls:",i.get("project_urls"))
for f in d["urls"]:
    print("  file:",f["filename"],f["size"])
PY
echo
echo "=== oh-my-hermes npm ==="
npm view oh-my-hermes version engines os cpu dist.unpackedSize dist.fileCount license 2>&1 | head -20
echo
echo "=== omh: does it ship a hermes plugin? ==="
npm pack oh-my-hermes --pack-destination /tmp --silent 2>&1 | tail -2
T=$(ls /tmp/oh-my-hermes-*.tgz 2>/dev/null|head -1); echo "tgz=$T"; ls -la "$T" 2>/dev/null
tar tzf "$T" 2>/dev/null | grep -iE "plugin|hermes|skills/" | head -25
