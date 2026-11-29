#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
sh scripts/prepare-sv6.sh
node scripts/check-classic-effects.cjs app/src/main/assets/tcg-classic-shrouded-fable.js
node --test tests/v07726-shrouded-fable.test.cjs tests/v07727-shrouded-fable-stage2.test.cjs tests/v07729-shrouded-fable-stage3.test.cjs tests/v07730-shrouded-fable-stage4.test.cjs tests/v07731-shrouded-fable-stage5.test.cjs tests/v07732-shrouded-fable-stage6.test.cjs tests/v07733-shrouded-fable-completion.test.cjs
node scripts/audit-classic-set.cjs --set sv6pt5 --no-cpu --strict-smoke --no-write
