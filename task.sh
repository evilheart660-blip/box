mkdir -p out
python3 -m venv /tmp/dv 2>/dev/null || true
P=/tmp/dv/bin/pip
$P install -q "av<13" 2>&1|tail -1
$P install -q dvitts 2>&1 | tail -6
echo "--- import ---"
/tmp/dv/bin/python -c "import dvitts; print('DVITTS_OK', getattr(dvitts,'__version__','?'))" 2>&1|tail -3
echo "--- cli ---"
/tmp/dv/bin/dvitts --help 2>&1 | head -20
# task-id: 1797323303594593405
