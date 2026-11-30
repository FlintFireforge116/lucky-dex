#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
sh scripts/prepare-sv8.sh
node scripts/check-classic-effects.cjs app/src/main/assets/tcg-classic-prismatic-evolutions.js
node --test tests/v07840-prismatic-evolutions.test.cjs tests/v07841-prismatic-evolutions-stage2.test.cjs tests/v07842-prismatic-evolutions-stage3.test.cjs tests/v07843-prismatic-evolutions-stage4.test.cjs tests/v07844-prismatic-evolutions-stage5.test.cjs tests/v07845-snap-matchup-search.test.cjs tests/v07846-water-lily-prismatic-stage6.test.cjs tests/v07847-prismatic-evolutions-stage7.test.cjs tests/v07847-cpu-denial-adaptation.test.cjs tests/v07850-prismatic-evolutions-stage8.test.cjs tests/v07851-prismatic-evolutions-stage9.test.cjs tests/v07852-prismatic-evolutions-stage10.test.cjs tests/v07853-prismatic-evolutions-stage11.test.cjs tests/v07854-prismatic-evolutions-stage12.test.cjs tests/v07855-prismatic-evolutions-complete.test.cjs tests/v069118-florio-effects-and-classic-gestures.test.cjs tests/v069123-founja-jungle.test.cjs
node scripts/audit-classic-set.cjs --set sv8pt5 --no-cpu --strict-smoke --no-write
