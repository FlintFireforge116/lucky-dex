#!/bin/sh
# Focused release checks; the wider historical promo chain is in prepare-sm-promos-regression.sh.
set -eu
cd "$(dirname "$0")/.."
python3 -B scripts/release_version.py
python3 -B scripts/check-gradle-source.py
node --test tests/v08022-sm-promos-stage16.test.cjs tests/v08021-sm-promos-stage15.test.cjs tests/v08020-sm-promos-stage14.test.cjs tests/v08019-sm-promos-stage13.test.cjs tests/v08018-sm-promos-stage12.test.cjs tests/v08017-sm-promos-stage11.test.cjs tests/v08016-sm-promos-stage10.test.cjs tests/v08015-sm-promos-stage9.test.cjs tests/v08014-sm-promos-stage8.test.cjs tests/v08013-sm-promos-stage7.test.cjs tests/v08012-sm-promos-stage6.test.cjs tests/v08011-sm-promos-stage5.test.cjs tests/v07464-unbroken-bonds-outcomes.test.cjs tests/v07467-unified-minds-outcomes.test.cjs tests/v07782-attack-copy-builder.test.cjs tests/v07471-hidden-fates-outcomes.test.cjs tests/v07473-cosmic-eclipse-outcomes.test.cjs tests/v08010-sm-promos-stage4.test.cjs tests/v07449-celestial-storm-continuation2.test.cjs tests/v07450-celestial-storm-completion.test.cjs tests/v08009-sm-promos-stage3.test.cjs tests/v07417-burning-shadows-final-26.test.cjs tests/v07418-burning-shadows-independent-audit.test.cjs tests/v08008-sm-promos-stage2.test.cjs tests/v08007-sm-promos-stage1.test.cjs tests/v08006-xy-promos-stage11.test.cjs tests/v08005-xy-promos-stage10.test.cjs tests/v07399-sun-moon-integration.test.cjs tests/v07400-sun-moon-completion.test.cjs tests/v07401-sun-moon-independent-audit.test.cjs
node scripts/audit-classic-set.cjs --set smp --strict-smoke --no-cpu --no-write
