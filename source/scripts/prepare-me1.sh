#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
sh scripts/prepare-rsv10pt5.sh
node scripts/check-classic-effects.cjs app/src/main/assets/tcg-classic-mega-evolution.js
node --test tests/v07896-mega-evolution-stage1.test.cjs tests/v07897-mega-evolution-stage2.test.cjs tests/v07898-mega-evolution-stage3.test.cjs tests/v07899-mega-evolution-stage4.test.cjs tests/v07900-mega-evolution-stage5.test.cjs tests/v07901-mega-evolution-stage6.test.cjs tests/v07902-mega-evolution-complete.test.cjs
node scripts/audit-classic-set.cjs --set me1 --no-cpu --strict-smoke --no-write
