#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
sh scripts/prepare-crystal-guardians-recovery.sh
python3 -B scripts/build-sm4.py
node --test --test-concurrency=2 tests/v07419-crimson-invasion-integration.test.cjs tests/v0742*-crimson-invasion*.test.cjs tests/v0790[7-9]-ascended-heroes*.test.cjs tests/v0791[0-3]-ascended-heroes*.test.cjs tests/v06973-classic-card-tap-and-energy-ui.test.cjs tests/v07151-card-first-battle-ui.test.cjs tests/v07185-energy-charge-choice-clarity.test.cjs tests/v07208-classic-bench-choices-energy-metadata.test.cjs tests/v08114-gameplay-energy-choices.test.cjs
