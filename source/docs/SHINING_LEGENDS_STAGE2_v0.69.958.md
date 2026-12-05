# LuckyDex v0.69.958 — Shining Legends stage 2

Baseline: v0.69.957 (61 of 81 prints). This source-relative patch adds 12 prints, bringing the expansion to 73/81 enabled. The expansion remains staged, not marked complete.

## New prints
3 Venusaur; 5 Breloom; 9 Shining Genesect; 11 Torkoal; 13 Volcarona; 25 Manaphy; 37 Arbok; 47 Spiritomb; 55 Hoopa; 63 and 73 Pokémon Breeder; 70 Warp Energy.

Card references: https://limitlesstcg.com/cards/SLG and individual numbered print pages; original pinned bulk card JSON could not be downloaded in this environment. The compact stage-2 fixture records the implemented adaptation, not a verbatim primary-source dump.

## Implementation notes
- Reused existing battle effects and energy mechanics, including non-stacking Jungle Totem, two-coin Sleep recovery, Grass energy redistribution, damage scaling, opposing-side switch choice, Water-specific healing, Active-only reduction/retreat lock, counter placement and Warp Energy's from-hand Active switch.
- Hoopa protects against historical Pokémon-EX and GX attacks (damage and effects), not modern lowercase ex.
- Pokémon Breeder remains playable on a healthy Active when the deck is nonempty; cannot be played from an empty deck.
- Stage 1 checks retained; stage-2 tests exercise player and opponent mechanics. Audit fixture supplies a damaged Active for the draw-and-heal scenario.

## Validation
`sh scripts/prepare-shining-legends.sh`: PASS, 433/433 tests, 246/246 synthetic attack/Trainer scenarios, zero skips, errors, warnings or review flags. Effect validation and source/version checks passed. The focused suite does not certify autonomous CPU strategy, full historical regression, APK or device behavior. GitHub Actions and device tests remain necessary.

## Remaining eight prints
19 Croconaw; 42 Shining Jirachi; 45 Marshadow; 53, 77, 77a Zoroark-GX; 57 Shining Arceus; 58 Damage Mover.

Apply the zip inside the repository's `source/` directory (or extract into that directory). Run `sh scripts/prepare-release.sh` for package verification; `sh scripts/prepare-release.sh --full` for full set preparation.
