#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
sh scripts/prepare-sv5.sh
node scripts/check-classic-effects.cjs app/src/main/assets/tcg-classic-twilight-masquerade.js
node --test tests/v07704-twilight-masquerade.test.cjs tests/v07705-twilight-masquerade-stage2.test.cjs tests/v07706-twilight-masquerade-stage3.test.cjs tests/v07707-twilight-masquerade-stage4.test.cjs tests/v07708-twilight-masquerade-stage5.test.cjs tests/v07709-twilight-masquerade-stage6.test.cjs tests/v07710-twilight-masquerade-stage7.test.cjs tests/v07711-twilight-masquerade-stage8.test.cjs tests/v07712-twilight-masquerade-stage9.test.cjs tests/v07713-twilight-masquerade-stage10.test.cjs tests/v07714-twilight-masquerade-stage11.test.cjs tests/v07715-twilight-masquerade-stage12.test.cjs tests/v07716-twilight-masquerade-stage13.test.cjs tests/v07717-twilight-masquerade-stage14.test.cjs tests/v07718-twilight-masquerade-stage15.test.cjs tests/v07719-twilight-masquerade-stage16.test.cjs tests/v07720-twilight-masquerade-stage17.test.cjs tests/v07721-twilight-masquerade-stage18.test.cjs tests/v07722-twilight-masquerade-stage19.test.cjs tests/v07723-twilight-masquerade-stage20.test.cjs tests/v07724-twilight-masquerade-stage21.test.cjs tests/v07725-twilight-masquerade-stage22.test.cjs
node scripts/audit-classic-set.cjs --set sv6 --no-cpu --strict-smoke --no-write
