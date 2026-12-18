#!/usr/bin/env bash
set -uo pipefail
cd om
echo "== brand-studies/stripe =="; ls examples/brand-studies/stripe/
echo "== MOTION.md head =="; head -70 examples/brand-studies/stripe/MOTION.md
echo "== product-promo template =="; ls template-library/product-promo/ 2>/dev/null
# task-id: 1797581815993273478
