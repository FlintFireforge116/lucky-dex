#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
python3 -B scripts/release_version.py
python3 -B scripts/check-gradle-source.py
node --test tests/v0803[1-6]-swsh-promos-stage*.test.cjs
node scripts/audit-classic-set.cjs --set swshp --strict-smoke --no-cpu --no-write
