#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
python3 -B scripts/release_version.py
python3 -B scripts/check-gradle-source.py
node --test tests/v07975-wizards-promos-stage1.test.cjs tests/v07974-sve-energy.test.cjs tests/v07973-ex-trainer-kits.test.cjs tests/v07972-trainer-galleries.test.cjs tests/v07971-kalos-starter-complete.test.cjs tests/v07970-double-crisis-complete.test.cjs tests/v07969-double-crisis-stage3.test.cjs tests/v07968-double-crisis-stage2.test.cjs tests/v07967-double-crisis-stage1.test.cjs tests/v07966-dragon-vault-complete.test.cjs tests/v07965-opening-coin.test.cjs tests/v07964-dragon-vault-stage1.test.cjs tests/v07304-next-destinies.test.cjs tests/v07963-best-of-game-stage2.test.cjs tests/v07962-best-of-game-stage1.test.cjs tests/v07961-southern-islands-stage2.test.cjs tests/v07960-southern-islands-stage1.test.cjs tests/v07959-shining-legends-stage3.test.cjs tests/v07958-shining-legends-stage2.test.cjs tests/v07957-shining-legends-stage1.test.cjs tests/v07333-classic-deck-quality.test.cjs tests/v06926-tcgp-manual-board.test.cjs tests/v06920-tcgp-battle-ui.test.cjs tests/v07151-card-first-battle-ui.test.cjs tests/v07262-stormfront-completion.test.cjs tests/v07394-steam-siege-completion.test.cjs tests/v07450-celestial-storm-completion.test.cjs tests/v07902-mega-evolution-complete.test.cjs tests/v07798-setup-attack-ai.test.cjs
node scripts/audit-classic-set.cjs --set basep --strict-smoke --no-cpu --no-write
node scripts/audit-classic-set.cjs --set sve --no-cpu --no-write
for set in tk1a tk1b tk2a tk2b swsh10tg swsh11tg swsh12tg; do
 node scripts/audit-classic-set.cjs --set "$set" --strict-smoke --no-cpu --no-write
done
