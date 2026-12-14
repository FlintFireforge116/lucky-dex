# Classic competitive Trainer utility — 1214hl

This pass adds a bounded, executable-effect-based tactical preference for ordinary Classic Competitive comparison. Ranked automatic candidates with the adaptive Trainer pool gain a marginal filler preference for uncovered tactical roles. Completed 30-card ordinary competitive comparisons receive up to 12 additional points from the best evaluated attack route's support coverage. Random generation, CPU generation, focused/direct construction, and themed comparisons do not receive the new construction preference. Existing legality, ownership, recipient and required engine checks are unchanged.

- Own switching and opponent targeted switching are separate. Escape Rope is not targeted gust. A switch requires potential Bench access; expensive retreat gets more credit than free retreat.
- A damage modifier must have a recognized unconditional effect and a static recipient matching the attacker. Credit is based on reducing the number of attacks against neutral targets of 120, 160, 180, 240, 280 or 320 HP; a single boost is assumed, not stacked damage every turn.
- Free healing gets credit when it could turn a two-hit KO into survival in neutral 80/100/130/180/240 damage scenarios. Dynamic filters, discard costs and conditional modifiers receive no new credit. They remain eligible under existing rules.
- Independent caps limit repeated role credit. Required engines and existing setup preferences remain in place; no forced role quota or automatic card deletion.

Matched audit: 12-set restricted catalogue (base1, sm35, swsh8, me5, swsh1, swsh2, swsh7, sm9, sv2, sm2, bw4, bw7), four candidates per scenario per version, ownership four copies per available card. Both prior and new outputs evaluated under the same 1214hl heuristic. All 48 candidates passed full draft ownership, deck legality and missing-Energy checks. Scores are not observed win rates.

| Type / seed | 1214hk selected | 1214hl selected |
|---|---:|---:|
| Water 13 | 271 | 277 |
| Water 47 | 275 | 277 |
| Lightning 13 | 264 | 264 |
| Fire 47 | 269 | 269 |
| Darkness 13 | 255 | 255 |
| Darkness 47 | 254 | 256 |

Average candidate score 253.21 → 254.25; tactical component 2.54 → 3.38. The best selected core IDs were unchanged in this small sample. A ranked Wailord ex (retreat 4) candidate replaced Energy Switch with Switch; another substituted Boss's Orders for Buff Padding. The scoring is approximate: it does not model live Bench access, hand draw timing, Weakness, competing Supporters/Tools, opponent identities, multiple boosters, or full match simulation. Complex synergy remains a subsequent concern.
