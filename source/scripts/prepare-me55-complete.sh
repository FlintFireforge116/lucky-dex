#!/bin/sh
# Scoped completion release validation; historical chain remains in prepare-me55.sh.
set -eu
cd "$(dirname "$0")/.."
python3 -B scripts/release_version.py
python3 -B scripts/check-gradle-source.py
node scripts/check-classic-effects.cjs app/src/main/assets/tcg-classic-30th-celebration.js
node --test tests/v07932-30th-celebration-stage1.test.cjs tests/v07933-30th-celebration-stage2.test.cjs tests/v07934-30th-celebration-stage3.test.cjs tests/v07935-30th-celebration-complete.test.cjs
node --test tests/v07931-pitch-black-complete.test.cjs tests/v07444-forbidden-light-completion.test.cjs tests/v07916-perfect-order-stage3.test.cjs tests/v07536-brilliant-stars.test.cjs tests/v07441-forbidden-light-mechanics.test.cjs tests/v07467-unified-minds-outcomes.test.cjs tests/v07853-prismatic-evolutions-stage11.test.cjs
node scripts/audit-classic-set.cjs --set me55 --no-cpu --strict-smoke --no-write
