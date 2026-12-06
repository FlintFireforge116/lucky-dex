#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
python3 -B scripts/release_version.py
python3 -B scripts/check-gradle-source.py
node --test tests/v07938-mcdonalds-early.test.cjs tests/v07939-mcdonalds-later.test.cjs tests/v07940-mcdonalds-modern.test.cjs tests/v0803[1-7]-swsh-promos-stage*.test.cjs
node scripts/audit-classic-set.cjs --set swshp --strict-smoke --no-cpu --no-write
