#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
sh scripts/prepare-sv8pt5.sh
node scripts/check-classic-effects.cjs app/src/main/assets/tcg-classic-journey-together.js
node --test tests/v07856-journey-together-stage1.test.cjs tests/v07857-journey-together-stage2.test.cjs tests/v07860-journey-together-stage3.test.cjs tests/v07861-journey-together-stage4.test.cjs tests/v07862-journey-together-stage5.test.cjs tests/v07863-journey-together-stage6.test.cjs tests/v07864-journey-together-stage7.test.cjs tests/v07865-journey-together-stage8.test.cjs tests/v07866-journey-together-stage9.test.cjs tests/v07867-journey-together-stage10.test.cjs tests/v07868-journey-together-stage11.test.cjs tests/v07869-journey-together-stage12.test.cjs tests/v07870-journey-together-stage13.test.cjs tests/v07871-journey-together-complete.test.cjs
node scripts/audit-classic-set.cjs --set sv9 --no-cpu --strict-smoke --no-write
