#!/bin/sh
# Focused release validation: unchanged live gameplay, new offline planning sandbox.
set -eu
cd "$(dirname "$0")/.."
python3 -B scripts/release_version.py
python3 -B scripts/check-gradle-source.py
python3 -B scripts/check-release-parity.py
node --test --test-concurrency=2 tests/v08120-cpu-planning-foundation.test.cjs tests/v08121-cpu-reveal-knowledge.test.cjs tests/v08119-energy-ui-and-cpu-safety.test.cjs tests/v07594-crown-zenith.test.cjs tests/v08116-wigglytuff-fairy-transfer.test.cjs tests/v08117-featured-dependencies.test.cjs tests/v08118-v-union-builder.test.cjs tests/v07938-mcdonalds-early.test.cjs tests/v08115-stadium-and-crunch.test.cjs
