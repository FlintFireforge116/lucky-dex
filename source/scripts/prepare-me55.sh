#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
sh scripts/prepare-me5.sh
node scripts/check-classic-effects.cjs app/src/main/assets/tcg-classic-30th-celebration.js
node --test tests/v07932-30th-celebration-stage1.test.cjs
node scripts/audit-classic-set.cjs --set me55 --no-cpu --strict-smoke --no-write
