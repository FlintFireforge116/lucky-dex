# Rules inventory and homebrew specification

This is the original audit checklist, not the latest verification register. For source-confirmed configuration and subsequent evidence see [source audit](source-audit/README.md) and [final baseline review](master/FINAL_BASELINE_REVIEW.md). Remaining VERIFY entries are open unless explicitly covered by later evidence. Classic and TCG Pocket are distinct formats; never silently apply one format's rules to the other. Compare each against the relevant official rules and historical card wording, recording intentional deviations.

| Area | Reported behaviour / audit requirement |
|---|---|
| Classic deck | REPORTED 30 cards; generated Energy Zone; Special Energy may occupy deck slots. Verify copy limits, Basic minimum, format restrictions and starting hand. |
| Classic prizes | REPORTED five-prize target in practice. Verify cup overrides, multi-prize Pokémon, simultaneous KOs and tie handling. |
| Hand | REPORTED finite cap below ten; exact cap and overflow behaviour VERIFY. Card conditions requiring ten cards need explicit adaptation, not silent failure. |
| Setup | VERIFY mulligans, opening draw, initial Active/Bench, first-player restrictions and RNG. |
| Turn | VERIFY draw, generated energy timing, manual attachment, Supporter/Stadium limits, evolution timing, attack termination and between-turn effects. |
| Zones | VERIFY deck, hand, discard, Active, Bench, prizes, lost zone, energy zone and any temporary zones; capacity, visibility, ownership and movement. |
| Energy | VERIFY generated type selection, multi-type decks, manual versus effect attachment, special energy restrictions, cost payment, discard, acceleration and retreat. |
| Damage | VERIFY weakness, resistance, rounding, damage counters versus damage, prevention, modifiers, bench damage and damage order. |
| Conditions | VERIFY sleep, paralysis, confusion, poison, burn, stacking, recovery, retreat restrictions, evolution and checkup order. |
| Evolution | VERIFY stages, fossils, eggs, Baby, Mega, BREAK, VMAX, VSTAR, V-UNION, GX, EX, ex, Tag Team, regional forms and custom SNAP rules. |
| Trainers | VERIFY Item, Supporter, Stadium, Tool, ACE SPEC, historical Trainer types, replacement, ownership and per-turn/per-deck limits. |
| Abilities | VERIFY trigger timing, optional versus mandatory, once-per-turn scope, suppression, reset on movement, continuous effects and hidden information. |
| Targeting | VERIFY eligible targets, choices, cancellation, zero-target effects, mandatory selections and CPU parity. |
| End game | VERIFY prizes, no Pokémon, deck-out, simultaneous victory, concession, rewards and turn limits. |
| Pocket | VERIFY deck size, points, energy generation, evolution, card pool, conditions, bench and hand caps independently. |
| Cups | VERIFY entry, deck lock, legality, progression, difficulty, random opponents, rewards, retry and save/resume. |
| Deck builder | VERIFY legal copy limits, evolutionary lines, energy compatibility, trainer prerequisites, synergy, format legality and generated energy. |
| CPU | REPORTED difficulty tiers Beginner through Expert; Expert searches up to five turns. VERIFY hidden-information boundaries, fallback, time budgets and legal action parity. |
| Collection | VERIFY pack prices, pull distributions, duplicate handling, tickets, unlocks, promo acquisition, sealed inventory and persistence. |
| Arcade | VERIFY existing rules for Ball Drop, Picross, Quiz, Voltorb Flip, Berry Picker and Fishing; reconcile payouts, replay, RNG, difficulty and accessibility. |
| Adventure | VERIFY current map, encounters, progression, rewards, battle rules, save state and links to collection. |
| Persistence | VERIFY save schema, migration, backup, reset, offline operation, transactions and recovery. |

## Impossible printed conditions
For every card, compare printed quantities and prerequisites to engine limits. Examples: ten-card hand, bench larger than allowed, prize counts, deck searches exceeding deck size, energy types absent from the format, unsupported zones and multiplayer-only targets. Record printed text, actual implementation, intended adaptation, rationale, boundary tests and approval. Do not automatically scale numbers: a threshold of ten may be an intentional restriction or may require a bespoke replacement. UI must show effective text or a clear homebrew note.
