# Classic competitive counterplay — 1214ho

Fixed equal-weight panel of 11 printed opponents. Evaluates only supported attack routes already produced by the competitive scorer. Uses printed Weakness/Resistance in both directions, including additive Weakness, repeat cadence, setup discount and spare-copy reliability. Score capped at 8. No opponent turns, ability interactions, Energy denial, healing or conditional bonus damage simulated. `covered` means quality >= 0.5 on this heuristic (not win probability). Not a metagame or format-restricted opponent model.

Matched comparison: previous and new optimiser; same seeds, four candidates per selection; both evaluated by new scorer. Pool: base1, sm35, swsh8, me5, swsh1, swsh2, swsh7, sm9, sv2, sm2, bw4, bw7. Ownership 4 copies per eligible ID. All candidates legal, owned and no missing required Energy.

| Types | Seed | Old selected | New selected | Old / new score | Selected coverage |
|---|---:|---|---|---|---|
| Water | 13 | me5-16 | me5-16 | 290 / 290 | 10/11 |
| Water | 47 | me5-16 | me5-16 | 289 / 289 | 10/11 |
| Lightning | 13 | swsh1-66 | swsh1-66 | 276 / 276 | 7/11 |
| Fire | 47 | swsh2-28 | swsh2-28 | 278 / 278 | 4/11 |
| Darkness | 13 | swsh7-214 | swsh7-214 | 263 / 263 | 6/11 |
| Darkness | 47 | swsh8-157 | swsh8-157 | 266 / 266 | 6/11 |
| Darkness, Fighting | 13 | swsh1-116 | swsh1-116 | 270 / 270 | 10/11 |
| Water, Lightning | 47 | swsh8-57 | swsh8-57 | 258 / 258 | 7/11 |
| Fire, Grass | 13 | swsh2-194 | swsh2-194 | 237 / 237 | 9/11 |
| Psychic, Metal | 47 | me5-103 | me5-103 | 272 / 272 | 11/11 |

All 10 selections unchanged. This is additional ranking evidence; no measured deck-strength improvement.
Tests: 50/50 targeted tests; 25/26 wider optimiser tests (known Test Lab heading failure previously reproduced on earlier baseline). Android and CI not tested.
