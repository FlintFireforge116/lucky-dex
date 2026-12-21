# Cups, tournaments and challenges — handbook 01

Baseline: supplied lucky-dex-main-1.zip (pre-lm); latest device observations are separate. Documentation only. Source definitions and tests outrank historical proposals. See source-index.txt and classic-formats.json. Do not interpret indexed tests as executed or all mechanics as certified.

## Current contracts
- Classic standard tier sequence: Beginner, Intermediate, Advanced, Expert. Starter: Beginner, Beginner, Intermediate. Expert Gauntlet: three Expert opponents. Endurance: Beginner, Intermediate, Advanced, Advanced, Expert, Expert. Second Chance permits two losses (elimination threshold); consult engine for exact transition. Mystery varies by seed.
- Era pools use explicit expansion IDs, not release-year guesses. See register. Optional composition presets must not inherit the random opponent SNAP99 filter. Explicit pool choices are copied, not live-linked to practice settings.
- Challenge restrictions: Basic Basics (Basic, single prize, no Rule Box); Single-Prize (at most one Prize); Underdog (100 HP max, single prize, no Rule Box); Pokémon Purist (30 Pokémon, no Trainers or Special Energy).
- Shared ruleset must be used for player validation, opponent generation and battle modifiers. Do not silently relax restrictions. Validate ownership for owned entry; lock deck, rules, seed and opponents. Preserve exact print IDs. Manual decks are not subject to automatic roster quality targets. See deck-builder handbook for ll/lm history.
- Preserve history, distinct format trophies and payout receipts; active Classic reward policy versions 1/2 must not be retroactively changed to v3. Loss, abandonment and Lab runs must not create extra rewards. Avoid duplicate settlement after reload. Keep test and owned progression separate.
- Classic milestone tickets: Era Explorer (five different era wins), Challenge Master (four original challenge wins), Expert Sweep (undefeated Expert Gauntlet), Era Champion (all ten original eras), Endurance Legend (undefeated Endurance). First three rare; last two epic. Preserve claim tracking.

## Pocket
Owned cups lock a 20-card deck and three opponents. Starter and Space-Time allow Promo A Trainers in addition to their specified expansions. Starter is single-point; Single-Point allows all supported expansions but only single-point Pokémon. Expert allows all supported expansions. Reject loaner-only cards and Classic cards. Loss/draw eliminates; no championship payout until completion. First and repeat rewards are separate. Interrupted rounds restart with same roster/opening shuffle, stale attempts rejected. Failed saves roll back; retry safe. Ownership loss blocks next round. Test Lab cannot enter owned cups. Preserve separate Solo progression.

## Rewards (coins / Dust)
Classic v3 full undefeated run totals from v08214lh test assertions; not final-round payouts. Older versions retain their schedules.

| Format | First | Repeat |
|---|---:|---:|
| Starter | 900 / 130 | 430 / 80 |
| Classic | 1790 / 250 | 1440 / 190 |
| Second Chance | 1690 / 240 | 1340 / 180 |
| Mixed-Type / Monotype | 2090 / 285 | 1640 / 210 |
| Era / Challenge | 2090 / 285 | 1640 / 210 |
| Expert Gauntlet | 2600 / 370 | 2100 / 280 |
| Endurance | 3810 / 495 | 3160 / 375 |
| Mystery seed 0 | 1990 / 275 | 1540 / 200 |
| Mystery seed 1 | 2650 / 365 | 2200 / 290 |
| Mystery seed 2 | 3710 / 460 | 3260 / 385 |
| Pocket Starter | 450 / 80 | 180 / 35 |
| Pocket Space-Time | 750 / 130 | 450 / 85 |
| Pocket Single-Point | 900 / 160 | 550 / 100 |
| Pocket Expert | 1200 / 220 | 800 / 150 |

Classic standard round v3: 80/10, 140/15, 220/25, 300/40 by tier; Starter 50/10 Beginner and 80/15 Intermediate. Championship and first-format bonuses are additional. Pocket rewards only at championship.

## Future work (proposals, not approved implementation)
1. Audit every format with real owned collections, sparse pools and full catalogues; measure viable attackers, setup and energy compatibility. Include the four-Pokémon EX deck regression and ll/lm recovery.
2. Expand era/expansion cups, type cups and mechanically themed cups (evolution, status, energy, single-prize); reuse central rule contracts and prove viability before exposure.
3. Improve category navigation, distinct completion indicators, deck review/edit and build-compatible-deck flow; show restriction reasons and first/repeat rewards before entry. Keep challenges optional. Preserve Random opponent option where legal.
4. Compare actual coins/Dust per minute with arcade and booster costs; avoid arbitrary reward inflation. User reported EX Expert championship 4/4, 22-turn final, 1650 coins/235 Dust final payout on lm; this is gameplay evidence, not an independently verified schedule.
5. Add seeded random restrictions only with bounded feasibility checks. Battle modifiers require shared engine/CPU support; all-heads plus repeat-until-tails must never loop indefinitely. No hidden-information advantage.
6. Add regression tests for legal locked opponents, save/reload, stale results, duplicate payouts, failed saves, first clears, milestones, format-specific UI and old saves before shipping changes.

Historical reference: source/docs/LUCKYDEX_TOURNAMENTS_AND_CHALLENGES.txt is explicitly archived; its proposed rules are not automatically current. Active roadmap takes precedence. Relevant current code: tcg-classic-tournaments.js, tcg-classic-rulesets.js, tcg-classic-tournament-battle.js, tcgp-battle-progress.js and tcgp-battle-ui.js. Key tests: v08214lh-cup-presentation-rewards and v08214jc-pocket-cups. Update this handbook with every cup mechanics or economy change.
