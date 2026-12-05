#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
python3 -B scripts/release_version.py
python3 -B scripts/check-gradle-source.py
node scripts/check-classic-effects.cjs app/src/main/assets/tcg-classic-shining-legends.js
node --test tests/v07957-shining-legends-stage1.test.cjs tests/v07958-shining-legends-stage2.test.cjs tests/v07959-shining-legends-stage3.test.cjs tests/v07953-pokemon-go-stage1.test.cjs tests/v07949-generations-stage1.test.cjs tests/v07333-classic-deck-quality.test.cjs tests/v07942-delta-reign-stage1.test.cjs tests/v07941-base-set-2.test.cjs tests/v07938-mcdonalds-early.test.cjs tests/v07939-mcdonalds-later.test.cjs tests/v07940-mcdonalds-modern.test.cjs
node scripts/audit-classic-set.cjs --set sm35 --strict-smoke --no-cpu --no-write
