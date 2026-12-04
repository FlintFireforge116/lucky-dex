#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
python3 -B scripts/release_version.py
python3 -B scripts/check-gradle-source.py
node scripts/check-classic-effects.cjs app/src/main/assets/tcg-classic-30th-classic-collection.js
node --test tests/v07936-30th-classic-collection.test.cjs tests/v07937-30th-classic-collection-complete.test.cjs
node --test tests/v07932-30th-celebration-stage1.test.cjs tests/v07933-30th-celebration-stage2.test.cjs tests/v07934-30th-celebration-stage3.test.cjs tests/v07935-30th-celebration-complete.test.cjs
node scripts/audit-classic-set.cjs --set me55c --no-cpu --strict-smoke --no-write
