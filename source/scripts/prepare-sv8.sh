#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
sh scripts/prepare-sv7.sh
node scripts/check-classic-effects.cjs app/src/main/assets/tcg-classic-surging-sparks.js
node --test tests/v07753-surging-sparks.test.cjs tests/v07754-surging-sparks-stage2.test.cjs tests/v07755-surging-sparks-stage3.test.cjs tests/v07756-surging-sparks-stage4.test.cjs tests/v07757-surging-sparks-stage5.test.cjs tests/v07758-surging-sparks-stage6.test.cjs tests/v07759-surging-sparks-stage7.test.cjs tests/v07760-surging-sparks-stage8.test.cjs tests/v07761-surging-sparks-stage9.test.cjs tests/v07762-surging-sparks-stage10.test.cjs tests/v07763-surging-sparks-stage11.test.cjs tests/v07764-surging-sparks-stage12.test.cjs tests/v07765-surging-sparks-stage13.test.cjs tests/v07766-surging-sparks-stage14.test.cjs tests/v07767-surging-sparks-stage15.test.cjs tests/v07768-surging-sparks-stage16.test.cjs tests/v07769-surging-sparks-stage17.test.cjs tests/v07770-surging-sparks-stage18.test.cjs tests/v07771-surging-sparks-stage19.test.cjs tests/v07206-holon-phantoms-audit.test.cjs tests/v07333-classic-deck-quality.test.cjs
node scripts/audit-classic-set.cjs --set sv8 --no-cpu --strict-smoke --no-write
