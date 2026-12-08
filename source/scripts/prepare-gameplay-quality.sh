#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
sh scripts/prepare-crystal-guardians-recovery.sh
python3 -B scripts/build-sm4.py
node --test --test-concurrency=2 tests/v07419-crimson-invasion-integration.test.cjs tests/v0742*-crimson-invasion*.test.cjs tests/v0790[7-9]-ascended-heroes*.test.cjs tests/v0791[0-3]-ascended-heroes*.test.cjs tests/v06973-classic-card-tap-and-energy-ui.test.cjs tests/v07151-card-first-battle-ui.test.cjs tests/v07185-energy-charge-choice-clarity.test.cjs tests/v07208-classic-bench-choices-energy-metadata.test.cjs tests/v08114-gameplay-energy-choices.test.cjs

# Source-only XY8/XY9 placeholders are replaced and checked in Gradle CI.
node --test --test-concurrency=2 tests/v08115-stadium-and-crunch.test.cjs tests/v07380-breakpoint-stage3.test.cjs tests/v07376-breakthrough-complete.test.cjs tests/v07377-breakthrough-audit.test.cjs tests/v07388-fates-collide-complete.test.cjs tests/v0741*-burning-shadows*.test.cjs

# XY1 generated in Android CI; source-only local runs use an Aromatisse fixture.
node --test --test-concurrency=2 tests/v08116-wigglytuff-fairy-transfer.test.cjs tests/v07322-xy-audit.test.cjs tests/v07332-xy-energy-zone-contract.test.cjs
