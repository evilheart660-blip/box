#!/usr/bin/env bash
set -uo pipefail
echo "== install blender =="
if ! command -v blender >/dev/null 2>&1; then
  sudo apt-get update -qq >/dev/null 2>&1
  sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq blender python3-numpy >/dev/null 2>&1
  # Ubuntu's blender package uses its own python that does not see system numpy
  export PYTHONPATH=$(python3 -c "import numpy, os; print(os.path.dirname(os.path.dirname(numpy.__file__)))" 2>/dev/null):${PYTHONPATH:-}
  echo "PYTHONPATH=$PYTHONPATH"
  blender -b --python-expr "import numpy; print('NUMPY_OK', numpy.__version__)" 2>&1 | grep -a NUMPY_OK
fi
blender --version 2>&1 | head -2

echo "== fetch boxing-universe =="
rm -rf /tmp/bu && mkdir -p /tmp/bu
for i in 1 2 3 4 5; do
  if curl -sL --retry 3 -o /tmp/bu.tar.gz https://codeload.github.com/evilheart660-blip/boxing-universe/tar.gz/refs/heads/master && tar -xzf /tmp/bu.tar.gz -C /tmp/bu --strip-components=1; then break; fi
  sleep 10
done

echo "== build boxer glb =="
blender -b --factory-startup --python /tmp/bu/02_ASSET_PRODUCTION/asset_maker/build_boxer.py -- --out /tmp/boxer.glb --name boxer 2>&1 | grep -aE "BOXER_|Error|error|Traceback|File \"|line " | head -30
ls -la /tmp/boxer.glb

echo "== glb inspection =="
python3 - <<'PY'
import json, struct
p="/tmp/boxer.glb"
d=open(p,"rb").read()
magic,ver,length=struct.unpack("<4sII", d[:12])
clen,ctype=struct.unpack("<II", d[12:20])
j=json.loads(d[20:20+clen])
print("GLB", magic, ver, length)
print("meshes", len(j.get("meshes",[])), "nodes", len(j.get("nodes",[])), "skins", len(j.get("skins",[])), "materials", len(j.get("materials",[])))
for s in j.get("skins",[]): print("skin joints", len(s.get("joints",[])))
for m in j.get("meshes",[]): print("mesh", m.get("name"), "prims", len(m.get("primitives",[])))
for m in j.get("materials",[]): print("mat", m.get("name"))
PY

echo "== copy artifact for upload =="
cp /tmp/boxer.glb ./boxer.glb && ls -la ./boxer.glb
# also keep a render preview if blender can do it headless (optional)
# task-id: 1798132110342882561
