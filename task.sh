#!/usr/bin/env bash
set -uo pipefail
git -c filter.lfs.process= -c filter.lfs.smudge= -c filter.lfs.required=false clone --depth 1 --single-branch --branch main https://github.com/nexu-io/openmotion.git om 2>&1 | tail -2
cd om
echo "== top =="; ls
echo "== motion.md files =="; find . -iname "*motion*.md" | head -10
echo "== template-library =="; ls template-library 2>/dev/null | head -20
# task-id: 1797581634619057544
