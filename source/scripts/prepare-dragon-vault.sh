#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
python3 -B scripts/release_version.py
python3 -B scripts/check-gradle-source.py
node --test tests/v07964-dragon-vault-stage1.test.cjs tests/v07304-next-destinies.test.cjs tests/v07963-best-of-game-stage2.test.cjs tests/v07962-best-of-game-stage1.test.cjs tests/v07961-southern-islands-stage2.test.cjs tests/v07960-southern-islands-stage1.test.cjs tests/v07959-shining-legends-stage3.test.cjs tests/v07958-shining-legends-stage2.test.cjs tests/v07957-shining-legends-stage1.test.cjs tests/v07333-classic-deck-quality.test.cjs
node scripts/audit-classic-set.cjs --set dv1 --strict-smoke --no-cpu --no-write
