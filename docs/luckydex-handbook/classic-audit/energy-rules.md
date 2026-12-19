# Classic Energy rules — audit 03

Status: static source inspection, not new battle outcome certification. Existing master rules remain authoritative for approved intent; current code is evidence of implementation, not automatic approval. Historical notes are evidence at their stated version.

## Current engine and homebrew contract
- Core `tcgp-battle-core.js` lines 369–378: each Classic side starts with 240 Basic Energy units outside its physical 30-card deck, distributed cyclically across selected types and seeded-shuffled. This is finite, despite older master rules calling it effectively unlimited. Do not silently refill or change the quantity.
- Core lines 447–456: at eligible turn start, shift the actual top unit into current Energy; next preview is the next queue entry; exhausted queue disables availability. Current drawn Energy and future supply are distinct.
- Master rules §3.2: normal Zone attachment and physical hand attachment have separate once-per-turn allowances. Effect-based attachments are additional when legal. Movement is not attachment from hand. Preserve source-specific triggers.
- Special Energy occupies physical deck slots. Generated Basic Energy materialised into hand is a real card, subject to hand cap and normal hand attachment. Attached Basic discard ledger and physical discard are distinct; recovery checks eligible sources and must use exact printed destination. Knockouts preserve recoverable Energy. Returning to deck is not generally returning to Zone.
- Effects lines 2203–2239: typed supply search takes first matching entry, unrestricted takes first; update next preview. Printed Basic deck-search adapter flips once per eligible attempt, tails spends attempt not unit, multi-search attempts independent. Generic any-card searches cannot offer synthetic Energy. Physical deck searches, hand attachments, discard recovery and normal attachments do not get this extra coin. Explicit Energy filters still require card-specific review.
- Do not confuse number of attached cards with provided units. Multi Energy provides one flexible unit (Colorless if other Special attached); Double Rainbow provides two on eligible evolved non-ex and reduces outgoing damage by 10 including Bench targets. Original versus projected type, attachment restrictions, suppression and exact physical UID must be retained.

## Named exceptions and boundaries
| Card/effect | Contract | Evidence |
|---|---|---|
| Computer Search | Physical deck only | Master C-ENERGY-015 |
| Charizard δ ex14-4 Peal of Thunder | Optional evolution trigger, actual top five physical cards, choose legal Energy including zero, discard rest | Master C-EX14-POWER-009 |
| Ampharos-EX Thunder Rod | Four coins for top four eligible units, no duplicate search gate | v401 |
| Kyurem VMAX swsh11-49/197 Glaciated World; Rhyperior swsh11-91 Geo Cannon | One coin: heads take eligible Zone unit, preserve physical deck; tails discard actual physical top, no attach or conditional bonus. No secondary coin. | approved Dec 3 rule, supersedes v569 |
| Magma Spurt ex4-10 | Five coins, 30 per sampled Fire/Fighting | master v558 |
| Lava Burst gym1-37 | Five coins, 20 per Fire | v559 |
| Rushing Magma neo4-39 | Five coins, 20 per Fire | v559 |
| Fiery Licks bw8-23 | Four coins, 50 per Fire | v559 |
| Big Sand Cannon swsh5-82 | Six coins, 60 per Fighting | v559 |
| Magma Mantle pl4-3 | Three coins, 60 + 20 per Fire/Metal | v559 |
| Combustion Pillar swsh1-24/188 | One coin, 90 + 90 per Fire | v559 |
| Eruption ecard3-17/H16 | One coin per side, 20 + 20 per Fire | v559 |
| Thunder Climb dp3-16 | Three coins, 50 + 10 per Lightning, capture matching units for attachment | v559 |
| Distilled Blast sm9-30 | Seven coins, 30 + 30 per Water; return matching Water and shuffle supply | v559 |
| Land's Judgment bw7-89/144 | Optional all Fighting payment, 80 + 70; projected type and initial eligible Special pool | v1183 |
| Cold Crush-GX sm7-31/154/171, sma-SV54 | Physical discard, Mist protection, Cubone Tree continuation, GX marker | v1183 |
| Articuno ex ex6-114; Shuppet ex5-72; Dark Golduck ex7-35; Empoleon bwp-BW56 | Optional bilateral payment; owner of printed selection chooses, protection does not undo voluntary payment | v1184 |
| Neo Darkness neo1-104, ecard1-158, ecard2-142 | +10 after weakness/resistance, historical self-damage drawback | master C-ENERGY-013 |
| EX Darkness ex1-93, ex9-86 | +10 before weakness/resistance only Darkness or Dark-named attacker | master C-ENERGY-013 |

Typed sampling consumes next supply unit on heads only, not current drawn unit or physical deck. Ledger spent units except captured/returned ones; CPU and preview use bounds without consuming RNG or reading hidden order. See effects `zoneSampleSpec`, `resolveZoneSample`.

## Audit requirements
For each candidate establish actual handler, approved adaptation, printed text, legal timing, source/destination, target, physical card identity, effective type, cost vs effect, optional stop, protection, suppression, both controllers, exhausted supply, full hand, stale choice and preview/CPU parity. Test no duplicate coin or attachment trigger. Do not blanket convert top-window effects: Electric Generator has a documented hybrid path, while Peal of Thunder does not. Review old infinite wording and historical gated statuses against current source before changing anything. No gameplay modifications in this package.

## Candidate inventory
20,203 records scanned; 6,524 Energy-related entries across 5,721 card IDs. Keyword categories overlap and can produce false positives/negatives. The JSON register is not a verified rule per card.

- attachment: 4021
- basic: 842
- deck: 1017
- discard: 2991
- hand: 1254
- movement: 577
- payment: 3296
- quantity: 1492
- return: 831
- special: 247
- top_window: 383
- zone: 89

## Historical source references
- `source/docs/GLOBAL_BASIC_ENERGY_SEARCH_COIN_RULE_v0.69.401.md`
- `source/docs/TYPED_ENERGY_ZONE_v0.69.559.md`
- `source/docs/CLASSIC_TOP_DECK_ENERGY_RULE.txt`
- `source/docs/CLASSIC_ALL_ENERGY_PAYMENTS_v0.69.1183.md`
- `source/docs/CLASSIC_BILATERAL_ENERGY_v0.69.1184.md`
- `source/docs/CLASSIC_BESPOKE_ENERGY_UI_v0.69.1197.md`
- `source/docs/DECK_TYPED_ENERGY_v0.69.1167.md`
- `source/docs/CLASSIC_ENERGY_ASSISTANCE_1214hj.md`
