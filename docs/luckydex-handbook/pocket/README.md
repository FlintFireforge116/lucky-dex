# Pocket TCG handbook — initial source audit

Baseline: supplied lucky-dex-main-1.zip (pre-lm). Master rules remain authoritative for approved policy; implementation observations are not new approvals. No runtime changes.

## Ruleset boundaries
Source: source/app/src/main/assets/tcgp-battle-core.js, pocket/classic profiles.

| Rule | Pocket | Classic |
|---|---|---|
| Deck | 20 | 30 |
| Opening hand | 5 | 7 |
| Hand limit | 10 | 8 |
| Default Bench | 3 | 3 |
| Victory | 3 points | 5 physical Prizes |
| Physical Prizes | 0 | 5 |
| First turn Energy | disabled | enabled |

Pocket must not inherit Classic overflow-to-bottom behavior or physical Prize and Special Energy conversions. The opening-turn Energy restriction applies to the first side on global turn one, not both players' first turns. The deck Energy validator accepts 1–3 distinct supported types; the historical v06937 workspace report describes a two-type UI selection limit. Verify UI versus validator before changing either. Multi-type generation is seeded; preserve the visible next Energy. Attack costs, not merely printed Pokémon types, determine payable Energy. Preserve real dual-type arrays.

## Legality and ownership
Source: tcgp-battle-decks.js; master rules part 4. Enforce 20 cards, canonical copy identity (two-copy default), owned quantities and complete playable evolution chains. Alternate art cannot grant ownership or evade copy limits. Preserve selected owned art, saved decks and manual choices. Developer exceptions must not award normal progression. FULL/battleEnabled gating is not proof of every interaction; PARTIAL/UNSUPPORTED cards must not be silently enabled or reduced to generic damage.

## Mechanics and card exceptions
The accompanying card-register.json preserves the source audit's exact IDs, attacks, abilities, effects, support reasons and point fields. Missing fields remain missing. This is an inventory, not a behavioral certification. Resolve printed conditions against the Pocket reducer and effects registry before changing them. Do not import Classic-specific hand, Prize, Energy, weakness or status assumptions. Preserve optional choices, legal targets, actual retreat payments, evolution timing exceptions, status checkup, triggered abilities, Tools, Stadiums and Fossils. Award points using the card's applicable point value and modifiers, not a blanket ex-name heuristic. Test simultaneous KOs and promotion before declaring victory.

## CPU and progression
Use legal actions and fair observations; never inspect hidden opponent cards or future RNG. Do not assume Classic five-turn planning parity. Historical v06937 report documents four tiers, sixteen solo challenges and first-clear rewards; those are historical evidence, not verified current economy. Check tcgp-battle-progress.js and tcgp-battle-solo.js before modifying rewards. Preserve reward-free practice/developer modes and replay protection.

## Maintenance
Update this handbook and relevant tests when rules or card support change. Record exact print/canonical IDs, handler, positive and negative cases, and any unresolved wording. No numerical rebalance or historical conflict resolution without approval. See source-index.json and regression-checklist.md.
