# Classic competitive core ranking — 1214hi

Build on 1214hh. The automatic player-side Classic Competitive comparison now uses ranked, independent attack-route evidence for the first three of the normal four slots, while the fourth keeps the existing seeded exploratory selector. For comparisons with fewer than four slots all slots may use ranking. The shortlist only activates for ordinary automatic builds (no focus card, retained draft, explicit Basic-only/rarity/theme restriction, constrained composition, or CPU difficulty). Card legality, owned/set/type filters, core-recovery and final completed-deck ranking remain in the existing paths. Family exclusions avoid repeatedly proposing different prints of the same evolutionary root in ranked slots. Unsupported routes remain available to the exploratory selector and normal fallback. No changes to Random, direct non-comparison generation, opponent generation or CPU decisions.

The same attack-route implementation is shared between prospective and completed deck scoring; prospective estimates use owned complete-line copies capped by ordinary line size and single-copy rules, completed estimates use actual included copies. Attack assumptions (including neutral HP targets, no assumed Energy acceleration, base conditional damage, recharge, and Prize durability) are unchanged from hh. Core selection metadata is attached only when the selected endpoint actually survives into the result.

## Matched pilot

Reproduce with `node source/scripts/audit-classic-core-ranking.cjs` from repository root. Four candidates per mode/scenario, equal seeds, base1/sm35/swsh8/me5, four copies of owned cards, selected-type enforcement enabled. The legacy comparator disables ranked-core selection only (both modes use hh final scoring and the same seed). All 48 candidates passed the owned draft, Classic legality and missing Energy checks. No game simulations or measured win rates.

| Type | Seed | Legacy max | Ranked max | Legacy mean candidate | Ranked mean candidate |
|---|---:|---:|---:|---:|---:|
| Water | 13 | 263 | 258 | 253.5 | 255.0 |
| Water | 47 | 255 | 258 | 240.0 | 250.75 |
| Darkness | 13 | 242 | 243 | 235.75 | 242.0 |
| Darkness | 47 | 252 | 244 | 242.5 | 241.75 |
| Fire | 13 | 237 | 242 | 230.25 | 232.0 |
| Psychic | 47 | 229 | 237 | 210.75 | 226.25 |

Overall average candidate score 235.46 -> 241.29; mean matchup score 36.17 -> 39.96. Mean selected score 246.33 -> 247.00; four selections improved, two declined. This is a small restricted-pool pilot using a heuristic which itself rewards the modeled routes. It does not establish a win-rate gain. Energy engines, complex attacks and matchup interactions remain later work. The fixed four-candidate budget is unchanged.

Targeted test command (55 tests):

```
node --test --test-concurrency=2 source/tests/v08161-competitive-plan-profile.test.cjs source/tests/v08149-optimizer-fairy-energy.test.cjs source/tests/v08157-optimizer-matched-playtests.test.cjs source/tests/v08214gn-classic-live-difficulty.test.cjs source/tests/v07793-core-recovery.test.cjs source/tests/v08214ek-deck-competitive-partners.test.cjs
```
