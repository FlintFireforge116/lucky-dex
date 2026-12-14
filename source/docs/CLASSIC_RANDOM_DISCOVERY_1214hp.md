# Classic Random discovery — 1214hp

Ordinary player-side Classic Random comparisons (no retained draft, focus, special theme, rarity/Basic-only filter, ruleset or explicit battle simulation) now prefer candidates without unsupported Trainers and with at least two Basic Pokémon. These preferences fall back gracefully when no candidate meets them. Selection uses a mixed seed, independent of power scores, among the remaining legal candidates. Candidate generation softly excludes previously featured Pokémon names within the same comparison; it can still reuse a name if no alternatives fit. Existing individual-card exclusion and V-UNION pathways remain. Competitive, single-deck generation, CPU, Pocket and constrained modes are unchanged.

Matched audit (four candidate attempts per mode, identical seeds, 12-set owned pool: base1, sm35, swsh8, me5, swsh1, swsh2, swsh7, sm9, sv2, sm2, bw4, bw7; four copies of each eligible card):

| Types / seed / style | Old feature | New feature | New eligible |
| --- | --- | --- | --- |
| Water / 13 / random | Cloyster | Inteleon V | 4 |
| Water / 47 / random | Frosmoth | Eiscue | 4 |
| Lightning / 13 / random | Toxtricity | Zeraora | 4 |
| Fire / 47 / random | Salazzle | Pyroar | 4 |
| Darkness / 13 / random | Umbreon VMAX | Sableye | 4 |
| Darkness / Fighting / 47 / random | Falinks | Sneasel | 4 |
| Water / 13 / competitive | Wailord ex | Wailord ex | n/a |

56/56 candidates passed owned draft, Classic deck legality and missing Energy checks. All had zero unsupported Trainer/Special Energy names in the shared synergy report. All six Random comparisons already had four different featured names before the change, and retained that diversity afterward; this sample does not demonstrate increased diversity. All four Competitive candidate IDs and scores matched the baseline in the control. No win-rate or full-catalogue comparison conclusion is implied. 54 targeted tests and 25 wider Random/optimizer guards passed.
