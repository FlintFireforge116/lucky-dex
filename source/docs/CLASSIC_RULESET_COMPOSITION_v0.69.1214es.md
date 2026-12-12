# ES — Composition-aware Classic rulesets

The shared ruleset is now used as a partial-draft budget during ordinary construction, including whole evolution-line capacity and reserved minima. Low-Trainer formats can expand the Pokémon roster using existing dependency, Energy, ownership and copy guards; eligible complete lines and early attackers are ranked with a modest ability-text support heuristic. Conflicting saved drafts are rejected instead of silently removing existing cards. All final validation remains mandatory. Automatic V-UNION lottery is skipped for active composition restrictions; focused V-UNION and legacy rescue paths still depend on final validation. No UI or tournament integration yet.

## Matched audit

Seed 17, Base Set Grass and Water and Scarlet & Violet Psychic, permitted printed types include Colorless, single-Prize cards only, both player styles and all four CPU tiers, no Special Energy. Run `node scripts/audit-classic-composition.cjs` from source; JSONL is emitted. Results:

| Format | ER | ES |
| --- | ---: | ---: |
| At most five Trainers | 0/18 | 18/18 |
| All Pokémon | 18/18 | 18/18 |
| Exactly 20 Pokémon and 10 Trainers | 0/18 | 18/18 |
| Total successful and validated | 18/54 | 54/54 |

All 18 low-Trainer candidates actually contain 25 Pokémon and five Trainers. All-Pokémon generation already worked on these ER fixtures; it is not a newly discovered capability. The composition-specific support heuristic is not a battle-strength guarantee and does not fully replace Trainer engines. Narrow inventories, explicit themes, V-UNION, unusual mechanics and positive Special Energy minima have not received the same generation audit. The partial-draft budget is not an exhaustive feasibility solver. Device timing, full regression and APK builds remain outstanding. Android version unchanged.

27 targeted/compatibility tests, 30 release contracts and copy-generator parity passed. ER regression updated to expect the now-feasible five-Trainer example to succeed. Next: add explicit rarity/era and Energy Zone filters, reusable presets, and broader feasibility stress tests before UI/tournament enforcement.
