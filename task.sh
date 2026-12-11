#!/usr/bin/env bash
set -uo pipefail
echo "=== python ==="; python3 -V
echo "=== chatterbox installed? ==="
python3 -c "import chatterbox, inspect, os; print('OK', os.path.dirname(chatterbox.__file__))" 2>&1 | head -5
echo "=== pip show ==="
pip3 show chatterbox-tts 2>&1 | head -6
echo "=== torch ==="
python3 -c "import torch; print('torch', torch.__version__, 'cuda', torch.cuda.is_available())" 2>&1 | head -3
echo "=== nproc/mem ==="; nproc; free -g | head -2
echo "=== disk ==="; df -h / | tail -1
echo "PROBE_DONE"
# task-id: 1796978304656270086
