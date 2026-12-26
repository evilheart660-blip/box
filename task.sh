#!/usr/bin/env bash
set -uo pipefail
python3 -m venv /tmp/gv >/dev/null 2>&1
/tmp/gv/bin/pip -q install graphifyy 2>&1 | tail -1
SP=$(/tmp/gv/bin/python -c "import graphify, os; print(os.path.dirname(graphify.__file__))")
echo "== zig.py =="
cat "$SP/extractors/zig.py"
echo "== extract.py extract_zig usage + _file_result =="
grep -n "def extract_zig" -A 5 "$SP/extract.py" | head -20
grep -n "def _file_result\|def _result(\|\"nodes\": \[" "$SP/extract.py" | head -10
# task-id: 1798307671662049602
