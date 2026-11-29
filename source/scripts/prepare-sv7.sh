#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
sh scripts/prepare-sv6pt5.sh
node scripts/check-classic-effects.cjs app/src/main/assets/tcg-classic-stellar-crown.js
node --test tests/v07734-stellar-crown.test.cjs tests/v07735-stellar-crown-stage2.test.cjs tests/v07736-stellar-crown-stage3.test.cjs tests/v07737-stellar-crown-stage4.test.cjs tests/v07738-stellar-crown-stage5.test.cjs tests/v07739-stellar-crown-stage6.test.cjs tests/v07740-stellar-crown-stage7.test.cjs tests/v07741-stellar-crown-stage8.test.cjs tests/v07742-stellar-crown-stage9.test.cjs tests/v07743-battle-regression.test.cjs tests/v07744-stellar-crown-stage10.test.cjs tests/v07745-prize-preview-deck-synergy.test.cjs tests/v07746-stellar-crown-stage11.test.cjs tests/v07747-stellar-crown-stage12.test.cjs tests/v07748-stellar-crown-stage13.test.cjs tests/v07749-stellar-crown-stage14.test.cjs tests/v07750-stellar-crown-stage15.test.cjs tests/v07751-stellar-crown-stage16.test.cjs tests/v07752-stellar-crown-complete.test.cjs tests/v07333-classic-deck-quality.test.cjs
node scripts/audit-classic-set.cjs --set sv7 --no-cpu --strict-smoke --no-write
