#!/usr/bin/env bash
set -uo pipefail
python3 -m venv /tmp/gv >/dev/null 2>&1
/tmp/gv/bin/pip -q install graphifyy 2>&1 | tail -2
SP=$(/tmp/gv/bin/python -c "import graphify, os; print(os.path.dirname(graphify.__file__))")
echo "PKG=$SP"
ls "$SP" | head -40
echo "== extractor signature sample (python) =="
sed -n '1,60p' "$SP/extractors/python_scope.py" 2>/dev/null | head -40
echo "== dispatch table =="
grep -n "_DISPATCH" "$SP/extract.py" | head -20
grep -n "def _get_extractor" -A 25 "$SP/extract.py" | head -40
echo "== a small extractor (bash) =="
sed -n '1,80p' "$SP/extractors/bash.py"
echo "== detect CODE_EXTENSIONS =="
grep -n "CODE_EXTENSIONS" "$SP/detect.py" | head -10
grep -n "\.gd" -r "$SP" | head -10
# task-id: 1798306631154654386
