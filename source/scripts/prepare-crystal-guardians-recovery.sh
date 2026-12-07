#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
python3 -B scripts/release_version.py
python3 -B scripts/check-gradle-source.py
python3 -B scripts/build-bw8.py
python3 -B scripts/build-bw9.py
python3 -B scripts/build-bw10.py
node --test tests/v07312-plasma-mechanics.test.cjs tests/v07312-plasma-storm.test.cjs tests/v07313-plasma-storm-checklist.test.cjs tests/v08105-plasma-storm-complete.test.cjs tests/v07314-plasma-freeze.test.cjs tests/v07315-plasma-freeze-checklist.test.cjs tests/v07316-plasma-blast.test.cjs tests/v07317-plasma-blast-completion.test.cjs tests/v07318-plasma-blast-build-fix.test.cjs tests/v08100-catalogue-sync.test.cjs tests/v08101-plasma-blast-recovery.test.cjs tests/v08102-plasma-blast-complete.test.cjs tests/v08103-plasma-freeze-recovery.test.cjs tests/v08104-plasma-freeze-complete.test.cjs tests/v0809[0-9]-*.test.cjs tests/v08106-crystal-guardians-celebi.test.cjs tests/v08107-crystal-guardians-alakazam.test.cjs tests/v08108-crystal-guardians-delcatty.test.cjs tests/v08109-crystal-guardians-swampert.test.cjs tests/v08110-porygon2-release.test.cjs tests/v08111-parasect-release.test.cjs tests/v08112-unown-keep.test.cjs tests/v08113-fossil-ditto.test.cjs tests/v06976-classic-fossil.test.cjs tests/v08089-neo-revelation-recovery-stage12.test.cjs tests/v08088-neo-revelation-recovery-stage11.test.cjs tests/v08086-neo-revelation-recovery-stage9.test.cjs tests/v07209-ex-crystal-guardians.test.cjs tests/v07210-crystal-charizard-physical-energy.test.cjs
