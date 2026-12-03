#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
sh scripts/prepare-sv10.sh
node scripts/check-classic-effects.cjs app/src/main/assets/tcg-classic-black-bolt.js
node --test tests/v07889-black-bolt-stage1.test.cjs tests/v07890-black-bolt-stage2.test.cjs tests/v07891-black-bolt-stage3.test.cjs tests/v07892-black-bolt-complete.test.cjs
node scripts/audit-classic-set.cjs --set zsv10pt5 --no-cpu --strict-smoke --no-write
