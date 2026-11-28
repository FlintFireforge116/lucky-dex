#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
node scripts/check-classic-effects.cjs app/src/main/assets/tcg-classic-temporal-forces.js
node --test tests/v07683-temporal-forces.test.cjs tests/v07689-temporal-forces-stage7.test.cjs tests/v07690-temporal-forces-stage8.test.cjs tests/v07691-temporal-forces-stage9.test.cjs tests/v07692-temporal-forces-stage10.test.cjs tests/v07693-temporal-forces-stage11.test.cjs tests/v07694-temporal-forces-stage12.test.cjs tests/v07695-temporal-forces-stage13.test.cjs tests/v07696-temporal-forces-stage14.test.cjs tests/v07697-temporal-forces-stage15.test.cjs tests/v07698-temporal-forces-stage16.test.cjs tests/v07699-temporal-forces-stage17.test.cjs tests/v07700-temporal-forces-stage18.test.cjs tests/v07701-temporal-forces-stage19.test.cjs tests/v07702-temporal-forces-stage20.test.cjs tests/v07703-temporal-forces-stage21.test.cjs tests/v069118-florio-move-audit.test.cjs tests/v07674-paldean-fates.test.cjs tests/v07652-paradox-rift.test.cjs tests/v07636-pokemon-151.test.cjs tests/v07401b-sm1-deck-picker-availability.test.cjs tests/v07557-adaptive-trainers.test.cjs tests/v07333-classic-deck-quality.test.cjs
node scripts/audit-classic-set.cjs --set sv5 --cpu --strict-smoke --no-write
python3 -B scripts/release_version.py
