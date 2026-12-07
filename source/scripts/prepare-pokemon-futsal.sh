#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
python3 -B scripts/release_version.py
python3 -B scripts/check-gradle-source.py
node --test tests/v07815-expert-opening.test.cjs
node --test tests/v07938-mcdonalds-early.test.cjs tests/v07939-mcdonalds-later.test.cjs tests/v07940-mcdonalds-modern.test.cjs tests/v0803[1-9]-swsh-promos-stage*.test.cjs tests/v08040-swsh-promos-stage10.test.cjs tests/v08041-swsh-promos-stage11.test.cjs tests/v08042-swsh-promos-stage12.test.cjs tests/v08046-swsh-promos-gap.test.cjs tests/v08043-sv-promos-stage1.test.cjs tests/v08044-sv-promos-stage2.test.cjs tests/v08045-sv-promos-stage3.test.cjs tests/v08047-sv-promos-gap1.test.cjs tests/v08048-sv-promos-gap2.test.cjs tests/v08049-sv-promos-gap3.test.cjs tests/v08050-mega-promos-stage1.test.cjs tests/v08051-mega-promos-stage2.test.cjs tests/v08052-mega-promos-stage3.test.cjs tests/v08053-mega-promos-stage4.test.cjs tests/v08054-mega-promos-stage5.test.cjs tests/v08055-mega-promos-stage6.test.cjs tests/v08056-trick-or-trade-2022.test.cjs tests/v08057-trick-or-trade-2023-2024.test.cjs tests/v08058-pop-series-1.test.cjs tests/v08059-pop-series-2.test.cjs tests/v08060-pop-series-3.test.cjs tests/v08061-pop-series-4.test.cjs tests/v08062-pop-series-5.test.cjs tests/v08063-pop-series-6.test.cjs tests/v08064-pop-series-7.test.cjs tests/v08065-pop-series-8.test.cjs tests/v08066-pop-series-9.test.cjs tests/v08067-pokemon-rumble.test.cjs tests/v08068-tcg-classic-venusaur.test.cjs tests/v08069-tcg-classic-charizard.test.cjs tests/v08070-tcg-classic-blastoise.test.cjs tests/v08071-pokemon-futsal.test.cjs tests/v07855-prismatic-evolutions-complete.test.cjs tests/v07699-temporal-forces-stage17.test.cjs tests/v07716-twilight-masquerade-stage13.test.cjs tests/v07723-twilight-masquerade-stage20.test.cjs tests/v07737-stellar-crown-stage4.test.cjs tests/v07602-galarian-gallery.test.cjs tests/v07256-legends-awakened-lvx-reuse.test.cjs tests/v07374-breakthrough-lvx-reuse.test.cjs tests/v07333-classic-deck-quality.test.cjs tests/v07536-brilliant-stars.test.cjs
node --test tests/v07478-rebel-clash-outcomes.test.cjs tests/v07481-darkness-ablaze-outcomes.test.cjs tests/v0343-pack-policy.test.cjs
node scripts/audit-classic-set.cjs --set swshp --strict-smoke --no-cpu --no-write
node scripts/audit-classic-set.cjs --set svp --strict-smoke --no-cpu --no-write
node scripts/audit-classic-set.cjs --set mep --strict-smoke --no-cpu --no-write
node scripts/audit-classic-set.cjs --set tot2022 --strict-smoke --no-cpu --no-write
node scripts/audit-classic-set.cjs --set tot2023 --strict-smoke --no-cpu --no-write
node scripts/audit-classic-set.cjs --set tot2024 --strict-smoke --no-cpu --no-write

node scripts/audit-classic-set.cjs --set pop1 --strict-smoke --no-cpu --no-write

node scripts/audit-classic-set.cjs --set pop2 --strict-smoke --no-cpu --no-write

node scripts/audit-classic-set.cjs --set pop3 --strict-smoke --no-cpu --no-write

node scripts/audit-classic-set.cjs --set pop4 --strict-smoke --no-cpu --no-write

node scripts/audit-classic-set.cjs --set pop5 --strict-smoke --no-cpu --no-write

node scripts/audit-classic-set.cjs --set pop6 --strict-smoke --no-cpu --no-write

node scripts/audit-classic-set.cjs --set pop7 --strict-smoke --no-cpu --no-write

node scripts/audit-classic-set.cjs --set pop8 --strict-smoke --no-cpu --no-write

node scripts/audit-classic-set.cjs --set pop9 --strict-smoke --no-cpu --no-write

node scripts/audit-classic-set.cjs --set ru1 --strict-smoke --no-cpu --no-write

node scripts/audit-classic-set.cjs --set clv --strict-smoke --no-cpu --no-write

node scripts/audit-classic-set.cjs --set clc --strict-smoke --no-cpu --no-write

node scripts/audit-classic-set.cjs --set clb --strict-smoke --no-cpu --no-write

node scripts/audit-classic-set.cjs --set fut20 --strict-smoke --no-cpu --no-write
