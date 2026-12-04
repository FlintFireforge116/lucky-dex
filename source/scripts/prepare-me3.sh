#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
sh scripts/prepare-me2pt5.sh
node scripts/check-classic-effects.cjs app/src/main/assets/tcg-classic-perfect-order.js
node --test tests/v07914-perfect-order-stage1.test.cjs tests/v07915-perfect-order-stage2.test.cjs tests/v07916-perfect-order-stage3.test.cjs tests/v07917-perfect-order-stage4.test.cjs
node scripts/audit-classic-set.cjs --set me3 --no-cpu --strict-smoke --no-write
