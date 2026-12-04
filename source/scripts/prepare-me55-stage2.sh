#!/bin/sh
# Scoped validation for the stage-2 source-only patch. The complete historical
# expansion chain remains available through prepare-me55.sh.
set -eu
cd "$(dirname "$0")/.."
python3 -B scripts/release_version.py
python3 -B scripts/check-gradle-source.py
node scripts/check-classic-effects.cjs app/src/main/assets/tcg-classic-30th-celebration.js
node --test tests/v07932-30th-celebration-stage1.test.cjs tests/v07933-30th-celebration-stage2.test.cjs
node --test tests/v07931-pitch-black-complete.test.cjs
node scripts/audit-classic-set.cjs --set me55 --no-cpu --strict-smoke --no-write
