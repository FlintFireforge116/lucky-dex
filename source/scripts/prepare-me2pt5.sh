#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
sh scripts/prepare-me2.sh
node scripts/check-classic-effects.cjs app/src/main/assets/tcg-classic-ascended-heroes.js
node --test tests/v07907-ascended-heroes-stage1.test.cjs tests/v07908-ascended-heroes-stage2.test.cjs tests/v07909-ascended-heroes-stage3.test.cjs tests/v07910-ascended-heroes-stage4.test.cjs tests/v07911-ascended-heroes-stage5.test.cjs tests/v07912-ascended-heroes-stage6.test.cjs tests/v07913-ascended-heroes-stage7.test.cjs
node scripts/audit-classic-set.cjs --set me2pt5 --no-cpu --strict-smoke --no-write
