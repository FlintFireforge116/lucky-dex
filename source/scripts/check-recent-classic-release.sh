#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
python3 -B scripts/check-gradle-source.py
node --test tests/v07399-sun-moon-integration.test.cjs tests/v07400-sun-moon-completion.test.cjs tests/v07401-sun-moon-independent-audit.test.cjs tests/v07401b-sm1-deck-picker-availability.test.cjs tests/v07333-classic-deck-quality.test.cjs
node --test tests/v077*-twilight-masquerade*.test.cjs tests/v077*-shrouded-fable*.test.cjs
node scripts/check-classic-effects.cjs app/src/main/assets/tcg-classic-shrouded-fable.js
node scripts/audit-classic-set.cjs --set sv6pt5 --no-cpu --strict-smoke --no-write
