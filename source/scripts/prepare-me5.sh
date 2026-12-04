#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
sh scripts/prepare-me4.sh
node scripts/check-classic-effects.cjs app/src/main/assets/tcg-classic-pitch-black.js
node --test tests/v07926-pitch-black-stage1.test.cjs
node --test tests/v07927-pitch-black-stage2.test.cjs
node --test tests/v07928-pitch-black-stage3.test.cjs
node --test tests/v07929-pitch-black-stage4.test.cjs
node --test tests/v07930-pitch-black-stage5.test.cjs
node --test tests/v07931-pitch-black-complete.test.cjs
node scripts/audit-classic-set.cjs --set me5 --no-cpu --strict-smoke --no-write
