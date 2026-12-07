#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
python3 -B scripts/release_version.py
python3 -B scripts/check-gradle-source.py
node --test tests/v08083-neo-revelation-recovery-stage6.test.cjs tests/v08082-neo-revelation-recovery-stage5.test.cjs tests/v08081-neo-revelation-recovery-stage4.test.cjs tests/v08080-neo-revelation-recovery-stage3.test.cjs tests/v06981-gym-full-coverage.test.cjs tests/v06989-gym-challenge-completion.test.cjs tests/v08079-neo-revelation-recovery-stage2.test.cjs tests/v08078-neo-revelation-recovery-stage1.test.cjs tests/v08077-classic-recovery-stage6.test.cjs tests/v08076-classic-recovery-stage5.test.cjs tests/v08075-classic-recovery-stage4.test.cjs tests/v08074-classic-recovery-stage3.test.cjs tests/v07523-celebrations-collection.test.cjs tests/v07525-celebrations-independent-audit.test.cjs tests/v08073-classic-recovery-stage2.test.cjs tests/v08072-classic-recovery-stage1.test.cjs tests/v07404-basic-energy-search-coins.test.cjs tests/v06976-classic-fossil.test.cjs tests/v06978-team-rocket-and-coin-side.test.cjs tests/v08069-tcg-classic-charizard.test.cjs tests/v07333-classic-deck-quality.test.cjs tests/v07815-expert-opening.test.cjs
