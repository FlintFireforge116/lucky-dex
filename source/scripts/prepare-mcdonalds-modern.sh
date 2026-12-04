#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
python3 -B scripts/release_version.py
python3 -B scripts/check-gradle-source.py
node scripts/check-classic-effects.cjs app/src/main/assets/tcg-classic-mcdonalds.js
node --test tests/v07938-mcdonalds-early.test.cjs tests/v07939-mcdonalds-later.test.cjs tests/v07940-mcdonalds-modern.test.cjs tests/v07333-classic-deck-quality.test.cjs
for set in mcd23 mcd24; do
 node scripts/audit-classic-set.cjs --set "$set" --no-cpu --strict-smoke --no-write
done
