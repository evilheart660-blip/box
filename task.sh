#!/usr/bin/env bash
set -uo pipefail
python3 -m venv /tmp/gv >/dev/null 2>&1
/tmp/gv/bin/pip -q install graphifyy 2>&1 | tail -1
SP=$(/tmp/gv/bin/python -c "import graphify, os; print(os.path.dirname(graphify.__file__))")
echo "== DISPATCH =="
sed -n '13568,13640p' "$SP/extract.py"
echo "== node/edge schema from go.py =="
sed -n '1,120p' "$SP/extractors/zig.py"
echo "== tail of zig.py =="
tail -80 "$SP/extractors/zig.py"
# task-id: 1798307128553139416
