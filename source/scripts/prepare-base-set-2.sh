#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
python3 -B scripts/release_version.py
python3 -B scripts/check-gradle-source.py
node scripts/check-classic-effects.cjs app/src/main/assets/tcg-classic-base-set-2.js
node --test tests/v07941-base-set-2.test.cjs tests/v07333-classic-deck-quality.test.cjs tests/v07938-mcdonalds-early.test.cjs tests/v07939-mcdonalds-later.test.cjs tests/v07940-mcdonalds-modern.test.cjs tests/v06964-tcg-base1-complete.test.js tests/v06964-tcg-base1-effects.test.js tests/v06964-tcg-base1-expanded-slice.test.js tests/v06964-tcg-base1-remaining-pokemon.test.js tests/v06964-tcg-base1-trainer-semantics.test.js
node scripts/audit-classic-set.cjs --set base4 --strict-smoke --no-write
