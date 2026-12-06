set -uo pipefail
echo "=== install omh CLI from npm (MIT, 9.3MB) ==="
npm install -g oh-my-hermes 2>&1 | tail -5
echo "exit=$?"
command -v omh; omh --version 2>&1 | head -3
echo
echo "=== omh plugin bundle layout (what it deploys into ~/.hermes/plugins) ==="
P=$(python3 -c "
import glob,importlib.util
" 2>/dev/null; npm root -g)/oh-my-hermes
echo "pkgroot=$P"; ls $P | head -12
echo
echo "=== does omh ship a hermes plugin.yaml? ==="
find / -name "plugin.yaml" -path "*omh*" 2>/dev/null | head -5
find $P -name "*.yaml" 2>/dev/null | head -10
echo
echo "=== omh setup non-interactive? ==="
omh --help 2>&1 | head -30
