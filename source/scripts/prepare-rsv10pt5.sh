#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
sh scripts/prepare-zsv10pt5.sh
node scripts/check-classic-effects.cjs app/src/main/assets/tcg-classic-white-flare.js
node --test tests/v07893-white-flare-stage1.test.cjs tests/v07894-white-flare-stage2.test.cjs tests/v07895-white-flare-complete.test.cjs
node scripts/audit-classic-set.cjs --set rsv10pt5 --no-cpu --strict-smoke --no-write
