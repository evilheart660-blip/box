#!/usr/bin/env bash
set -uo pipefail
echo "== install blender =="
if ! command -v blender >/dev/null 2>&1; then
  sudo apt-get update -qq >/dev/null 2>&1
  sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq blender python3-numpy >/dev/null 2>&1
  export PYTHONPATH=$(python3 -c "import numpy, os; print(os.path.dirname(os.path.dirname(numpy.__file__)))" 2>/dev/null):${PYTHONPATH:-}
  blender -b --python-expr "import numpy; print('NUMPY_OK', numpy.__version__)" 2>&1 | grep -a NUMPY_OK
fi
blender --version 2>&1 | head -1

echo "== fetch boxing-universe =="
rm -rf /tmp/bu && mkdir -p /tmp/bu
for i in 1 2 3 4 5; do
  if curl -sL --retry 3 -o /tmp/bu.tar.gz https://codeload.github.com/evilheart660-blip/boxing-universe/tar.gz/refs/heads/master && tar -xzf /tmp/bu.tar.gz -C /tmp/bu --strip-components=1; then break; fi
  sleep 10
done

echo "== build boxer glb =="
blender -b --factory-startup --python /tmp/bu/02_ASSET_PRODUCTION/asset_maker/build_boxer.py -- --out /tmp/boxer.glb --name boxer 2>&1 | grep -aE "BOXER_|Error|error|Traceback|line " | head -20

echo "== build crowd glb =="
blender -b --factory-startup --python /tmp/bu/02_ASSET_PRODUCTION/asset_maker/build_crowd.py -- --out /tmp/crowd.glb 2>&1 | grep -aE "CROWD_|Error|error|Traceback|line " | head -20

echo "== glb inspection =="
python3 - <<'PY'
import json, struct, os
for p in ("/tmp/boxer.glb", "/tmp/crowd.glb"):
    if not os.path.exists(p):
        print("MISSING", p); continue
    d=open(p,"rb").read()
    clen=struct.unpack("<I", d[12:16])[0]
    j=json.loads(d[20:20+clen])
    print(os.path.basename(p), "size", len(d), "meshes", len(j.get("meshes",[])), "nodes", len(j.get("nodes",[])), "skins", len(j.get("skins",[])), "materials", len(j.get("materials",[])))
    acc=j.get("accessors",[])
    tris=0
    for m in j.get("meshes",[]):
        for pr in m.get("primitives",[]):
            if "indices" in pr: tris += acc[pr["indices"]]["count"]//3
    print("  tris", tris)
PY

echo "== copy artifact for upload =="
cp /tmp/boxer.glb ./boxer.glb
[ -f /tmp/crowd.glb ] && cp /tmp/crowd.glb ./crowd.glb
ls -la ./boxer.glb ./crowd.glb 2>/dev/null
# task-id: 1798182963729064187
