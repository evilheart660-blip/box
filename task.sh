#!/bin/bash
git clone --depth 1 https://github.com/olatunde85/3d-gen.git
cd 3d-gen
npm install
npm run setup-assets
npx ara3d export --preset "The Soldier" --formats glb
mkdir -p /tmp/box-artifact
cp ara3d-out/*.glb /tmp/box-artifact/
# task-id: 1797667486719617908
