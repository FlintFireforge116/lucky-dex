# Classic deck builder: anchor-first rebuild (next development priority)

Status: design and acceptance criteria only, recorded in v0.69.771. Existing deck selection unchanged. Prioritize this before the next expansion.

## Problem
The existing `tcg-deck-synergy.js` metadata walker and `tcg-classic-deck-builder.js` adaptive/marginal scoring mix broad roles with narrower compatibility. Generic draw/energy points must never make an incompatible card eligible. Audit and extend the existing metadata, rather than creating a competing second classification system.

## Required metadata and selection pipeline
1. Cover every registered playable Pokémon, Trainer and Special Energy, including custom sets and alternate prints. Share semantic metadata across mechanically identical prints but retain print identity, ownership and legality. Include attack cost vectors, energy types, evolution chains, named partners, Ancient/Future/Tera/GX/etc. labels, effect roles, target restrictions, activation resources, provides/requires/payoff quantities and conditions. Derive structured tags from effect descriptors first; audit ambiguous printed text and explicit overrides. A coverage report must identify missing or unreviewed metadata; no silent generic fallback for narrow effects.
2. Choose the anchor(s) first; preserve explicitly selected cards. Build a dependency graph with hard requirements, beneficial engines, shared resource requirements, and optional payoffs. Select legal evolution lines and named partners before general support. For random/CPU decks choose a coherent anchor, then apply the same pipeline.
3. Establish the deck's actual attack-energy demand, including expensive attacks, additional-cost requirements, Energy-in-hand/discard/Zone differences and Special Energy payoffs. Pick synergistic Pokémon, targeted Trainers and Energy providers that can service those needs; distinguish search/recovery from actual acceleration.
4. Hard-filter incompatible cards before scoring. Species/trait/type/zone/Stage/Tool requirements must match actual reachable targets in the draft, not merely a shared broad role. Evaluate conditional draw/heal/acceleration by its prerequisite, not by a generic draw/heal tag. Re-evaluate after every structural change; repair or reject invalid combinations.
5. Add general draw, search, healing, switching and recovery only after the anchor package, with sensible role balance and duplicate penalties. Do not fill missing engine slots with unrelated narrow cards. Preserve current Classic deck size, copy restrictions, ownership, set scope, evolution rules, ACE SPEC and Energy Zone conventions. If a required partner is unavailable, explain the missing dependency rather than silently substituting an incompatible card; where feasible offer a legal alternative anchor/package.
6. Add reproducible seed-based tests and a per-card rationale/diagnostic (anchor, evolution, named partner, accelerator, payoff, generic staple). Report dependency coverage, attack cost feasibility and incompatible-card count. Player and CPU use identical compatibility rules, not necessarily identical strategies. Audit existing sets in batches, retaining the engine's current tests and mechanic-first reuse policy.

## Required acceptance fixtures
- Water Lily: never automatically select in a deck with no usable Water Energy demand/recipient. Positive Water deck case with the appropriate resource source.
- Professor Sada's Vitality: no selection in non-Ancient decks; positive Ancient case requires a realistic Basic Energy discard/attachment route. A generic draw label cannot override the prerequisite.
- User-reported Pidgeot/Magikarp TAG TEAM: verify exact custom/canonical card ID and printed dependency; ensure a compatible Magikarp partner is selected when required and available. Unavailable partner produces a diagnostic. Avoid name-only guessing.
- Magikarp & Wailord-GX: expensive Water attacks must drive selection of compatible Water acceleration Pokémon/Trainers and appropriate energy sources, not merely generic Energy search. Test actual turn feasibility using Classic rules.
- Wigglytuff with Special Energy payoff: select usable Special Energy and supporter synergy; avoid incompatible Special Energy.
- Meowstic / Chill Teaser Toy and Mesprit / Uxie / Azelf: named dependencies and compatible partners, when available. Include negative tests for superficially similar but incompatible cards.
- Cross-generation test matrix: selected anchor retained, evolution chains playable, restricted Trainers have actual targets, energy engine supports costs, no illegal copies or ACE SPEC, no unsupported cards; deterministic seeds and player/CPU coverage.

Do not mark this work complete based only on individual regression fixes or tag presence. The builder must produce demonstrably coherent decks across the whole eligible catalogue.
