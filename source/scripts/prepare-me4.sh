#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
sh scripts/prepare-me3.sh
node scripts/check-classic-effects.cjs app/src/main/assets/tcg-classic-chaos-rising.js
node --test tests/v07918-chaos-rising-stage1.test.cjs tests/v07919-chaos-rising-stage2.test.cjs tests/v07920-chaos-rising-stage3.test.cjs tests/v07921-chaos-rising-stage4.test.cjs tests/v07922-chaos-rising-stage5.test.cjs tests/v07923-chaos-rising-stage6.test.cjs tests/v07924-chaos-rising-stage7.test.cjs tests/v07925-chaos-rising-complete.test.cjs
node scripts/audit-classic-set.cjs --set me4 --no-cpu --strict-smoke --no-write
