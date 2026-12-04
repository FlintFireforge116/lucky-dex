#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
sh scripts/prepare-me1.sh
node scripts/check-classic-effects.cjs app/src/main/assets/tcg-classic-phantasmal-flames.js
node --test tests/v07903-phantasmal-flames-stage1.test.cjs tests/v07904-phantasmal-flames-stage2.test.cjs tests/v07905-phantasmal-flames-stage3.test.cjs tests/v07906-phantasmal-flames-stage4.test.cjs
node scripts/audit-classic-set.cjs --set me2 --no-cpu --strict-smoke --no-write
