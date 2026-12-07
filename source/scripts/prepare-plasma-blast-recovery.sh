#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
python3 -B scripts/release_version.py
python3 -B scripts/check-gradle-source.py
python3 -B scripts/build-platinum.py
python3 -B scripts/audit-platinum-checklist.py
python3 -B scripts/build-bw10.py
node --test tests/*platinum*.test.cjs tests/v07316-plasma-blast.test.cjs tests/v07317-plasma-blast-completion.test.cjs tests/v07318-plasma-blast-build-fix.test.cjs tests/v08100-catalogue-sync.test.cjs tests/v08101-plasma-blast-recovery.test.cjs tests/v08102-plasma-blast-complete.test.cjs tests/v0809[0-9]-*.test.cjs
