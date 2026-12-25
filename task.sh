#!/usr/bin/env bash
set -uo pipefail
cd "${BOX_ROOT:-.}" 2>/dev/null || true

echo "== blender 4.2.3 =="
if ! command -v blender >/dev/null 2>&1 && [ ! -x /tmp/blender/blender ]; then
  curl -sL --retry 3 -o /tmp/bl.tar.xz https://download.blender.org/release/Blender4.2/blender-4.2.3-linux-x64.tar.xz
  mkdir -p /tmp/blender && tar -xJf /tmp/bl.tar.xz -C /tmp/blender --strip-components=1
fi
BL=/tmp/blender/blender
[ -x "$BL" ] || BL=$(command -v blender)
"$BL" --version 2>&1 | head -2
echo "blender bin: $BL"

echo "== download MPFB2 + CC0 skin assets =="
[ -f /tmp/mpfb.zip ] || curl -sL --retry 3 -o /tmp/mpfb.zip https://files.makehumancommunity.org/plugins/mpfb2-latest.zip
ls -la /tmp/mpfb.zip
if [ ! -d /tmp/skins ]; then
  curl -sL --retry 3 -o /tmp/skins.zip https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip
  ls -la /tmp/skins.zip
  mkdir -p /tmp/skins && unzip -q /tmp/skins.zip -d /tmp/skins
fi
find /tmp/skins -name "*.mhmat" | head -5
find /tmp/skins -name "*.mhmat" | wc -l

echo "== fetch boxing-universe =="
rm -rf /tmp/bu && mkdir -p /tmp/bu
ok=0
for i in 1 2 3 4 5 6; do
  if curl -sL --retry 3 -o /tmp/bu.tar.gz https://codeload.github.com/evilheart660-blip/boxing-universe/tar.gz/refs/heads/master && tar -xzf /tmp/bu.tar.gz -C /tmp/bu --strip-components=1; then ok=1; break; fi
  sleep 10
done
[ "$ok" = 1 ] || { echo FETCH_FAILED; exit 1; }

echo "== build realistic boxer (MPFB2) =="
$BL -b --factory-startup --python /tmp/bu/02_ASSET_PRODUCTION/asset_maker/build_human_mh.py -- \
  --mpfb /tmp/mpfb.zip --skins /tmp/skins --out /tmp/boxer_mh.glb \
  --name boxer_mh --gender 1.0 --muscle 0.88 --weight 0.52 --height 0.58 --caucasian 1.0 --tex 1024 \
  2>&1 | grep -aE "ARGS|MPFB_|HUMAN|BONES|BAKED|SKIN|PBR_|CLIP|CLIPS_TOTAL|EXPORTED|GLB_|Traceback|Error|error:" | head -60

ls -la /tmp/boxer_mh.glb 2>/dev/null
cp /tmp/boxer_mh.glb ./boxer_mh.glb 2>/dev/null || echo "NO_GLB"
# task-id: 1798225804670394665
