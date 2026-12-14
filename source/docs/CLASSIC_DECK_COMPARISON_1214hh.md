# Classic competitive deck comparison — v0.69.1214hh

A first bounded change to player-side Classic Competitive comparison with the default any-theme strategy. The existing candidate generator, CPU difficulty, rules, and random builder are unchanged. Scores are heuristic, not win rates. The matchup profile recognizes only documented simple printed damage routes; conditional bonuses, special costs, acceleration, weaknesses and complex strategies are not assumed. A missing route is not a legality failure.

Matched candidate audit: four candidates per scenario, fixed seeds, full eligible inventory from base1, sm35, swsh8 and me5. No playtest simulation. The old selection is reconstructed by subtracting the new matchup bonus and applying the previous 24-point band rotation to the same candidates. All 16 candidates passed owned-draft validation, Classic deck legality and typed Energy checks.

| Type | Seed | Old selection | New selection | Old selection scored with new profile | New score |
|---|---:|---|---|---:|---:|
| Water | 13 | sm35-24 | swsh8-57 | 258 | 263 |
| Water | 47 | swsh8-66 | sm35-20 | 241 | 255 |
| Darkness | 13 | swsh8-167 | me5-50 | 241 | 242 |
| Darkness | 47 | swsh8-174 | swsh8-175 | 233 | 252 |

The selected print is the generator focus, not necessarily the best attack in the full deck. The sample is restricted and does not establish a win-rate improvement. Full-inventory diversity, alternate attack sequencing, conditional damage, acceleration and generation-level anchor ranking remain follow-up work.
