# Classic audit 06 — Trainers, Stadiums, Tools and Powers

Evidence: supplied lucky-dex-main.zip, source/app/src/main/assets/tcgp-battle-core.js (C) and tcgp-battle-effects.js (E). Line numbers refer to this snapshot. Static inspection, not new battle tests. Catalogue inventory is derived from the preceding source audit. No rule changes authorized.

## Classification and legality
- C1557: trainerType uses trainerType, then subtype, then Item; Pokémon Tool normalizes to Tool. AttachedTrainer is distinct (C2195 onward). Preserve printed Power/Body/Ability metadata rather than assuming all are modern Abilities.
- C2128–2131: Item locks, ACE SPEC-specific lock (Genesect sv6pt5-40 with attached Tool), opposing Active Copperajah sv6pt5-42 Stadium lock and generic/type-specific action locks are distinct gates.
- C2188: Supporter use normally blocks further Supporters; Surge turn permits up to three, bw8-46 unsuppressed permits up to two. Do not infer first-turn rules from this branch alone.
- C2211–2227: Tool placement requires supported descriptors, legal target and free capacity. Stadium play checks supported effect, same-name exclusion across both Stadium slots, per-turn use and specific exceptions.
- E34618–34621: default Tool capacity one; θ Double gives two; Multi Adapter aura gives Rotom at least two; unsuppressed passive capacity rules can increase it. Synthetic override is a separate branch. Suppression of a capacity-granting source may require overflow resolution (C3405).

## Exact card exceptions and interactions
| ID | Current source behavior | Evidence |
|---|---|---|
| swsh4-12 Shiftry | Opposing Active unsuppressed Shifty Substitution replaces Supporter effect with draw three, including legality rather than merely resolution | C1558–1564,4082 |
| me4-83 Transformation Tome | Commits two copies before Trainer prevention; second missing throws | C4084–4090 |
| swsh12-163 Quad Stone | One-copy heal 10 action or four-copy heal-all action | C2132–2136 |
| sm5-129 / sm5-168 Missing Clover | One or four copies; four counted by name | C2137–2141 |
| neo4-105 | Cannot play at hand size five or greater (check actual print text before changing) | C2190 |
| xy4-102 Robo Substitute | Places a Pokémon slot on Bench, not ordinary discard resolution | C2142,4097–4100 |
| pl1-116 / pl2-95 | Tool target restricted to Pokémon SP | C673–694,2193 |
| xy4-97 / xy4-98 | Tool target requires pokemonEX flag | C677 |
| SNAPFLORIO-103 | Battle Stick target must have Bidoof in name | C688,2210–2213 |
| xy5-21 Ninetales | Barrier Shrine blocks both sides playing Stadium from hand | C2216–2218 |
| me4-75 Ange Floette | Requires Prism Tower; exception to already-used Stadium gate | C2222–2226 |
| sm12-187 Chaotic Swell | Replacement discards both Stadiums, clears current Stadium and consumes Stadium use | C4140 onward |
| gym2-101 / gym2-115 | AttachedTrainer targets Brock's / Koga's Pokémon respectively | C2195–2197 |
| pl1-1 Ampharos | Damaged Pokémon's printed Poké-Powers blocked while qualifying source unsuppressed | C1547–1552 |
| swsh5-136 Tool Jammer | Opposing Active's Tools suppressed except opposing Tool Jammer itself; global suppression checked | E852–860 |

## Resolution and suppression
- C4081 onward: Trainer removed from hand before resolution. Dizzying Wind tails discards even Stadium/Tool/Supporter and consumes relevant Supporter/Stadium use. Do not model a failed flip as a refunded play.
- C1553–1556: disabledByStatus checks Sleep, Confusion and Paralysis; Expedition/all-condition flags additionally include Poison and Burn.
- E836–860: attached Tools and active Tools differ. Global suppression checks Wicked Wind and specified Stadiums, then Garbotoxin interaction, opposing Carracosta and other sources. Garbotoxin counts physically attached Tools even if effects suppressed. Do not remove physical attachment merely because its effect is inactive.
- E34707 onward: ability suppression depends on zone, subject and source; includes BREAK-specific suppression, non-Basic Stadium suppression, self-KO activated Ability suppression, Colorless Stadium suppression and opposing Active Midnight Fluttering. Results not cached across actions. This is an entry-point index, not an exhaustive enumeration of all branches.
- C140: active Stadium lookup can return null under Wicked Wind or New Moon protection; physical Stadium presence and effective Stadium are different.

## Verification backlog
1. Test Supporter allowance combinations, failed Trainer coin flips and Shifty Substitution with otherwise illegal costs.
2. Test Tool capacity shrink, physical attachment vs effect suppression, Garbotoxin/Jammer interactions and historical target restrictions.
3. Test Stadium replacement, same-name exclusion, second Stadium, orientation and suppression independently.
4. Test every historical Power status flag and optional/mandatory effect selection for player and CPU.
5. Audit each candidate by exact ID and descriptor, recording source, printed vs effective text, legal actions, resolution, CPU handling, regression test and approval status. Never treat FULL metadata as proof of behavioral correctness.
6. Review deck construction restrictions (ACE SPEC, named limits, historical classifications) separately from play legality. No balance decisions made here.

## Inventory
trainer-power-candidates.json contains 6,955 unique catalogue records selected by Trainer kind, nonempty abilities or Ancient Trait. 2,774 Trainer prints: 1,142 Supporter, 995 Item, 323 Tool, 290 Stadium, 14 Pokémon Tool, 10 AttachedTrainer. Alternate prints included. No claim that every candidate is an exception.
