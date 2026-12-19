# Master construction plan (proposed priorities)

## P0 — Preserve and understand
- Inventory source modules, data, tests, workflows, save formats and existing docs; establish reproducible build and baseline APK.
- Audit all Classic/Pocket rules and every card print; classify implemented, adapted, unsupported, bug, ambiguous. Build machine-readable registry and coverage report. Add boundary fixtures for impossible printed conditions.
- Establish baseline device timings, CPU search latency, economy payouts, legal deck rate and save compatibility. Track regressions against fixed seeds.

## P1 — TCG depth and reliability
- Centralise rule constants per format; reconcile UI text and engine legality. Introduce explicit effect handlers and unsupported-effect reporting rather than silently doing nothing.
- Test energy, damage, conditions, targeting, hidden information, simultaneous triggers and endgame edge cases. Audit every historical mechanic and SNAP99 custom card.
- Improve builder archetypes, evolution chains, energy curves, acceleration, recovery, trainer prerequisites, rarity and format filtering. Validate all generated decks before save or cup entry.
- Improve CPU tactical and strategic decisions; compare difficulties on matched seeds; measure strength, legality and latency. Avoid hidden information and artificial cheating.
- Improve battle presentation, card inspection, touch targets, attack preview, status feedback, readable logs and optional diagnostics.

## P2 — Cups and progression
- Add proposed type purist, dual-type, era/set, rarity, evolution, singleton, no-rule-box, budget, draft/sealed, themed SNAP, endurance and rotating challenge cups. Each needs explicit legality, unlocks, opponents, rewards, progression and retry rules.
- Validate pool feasibility against real collection sizes; provide compatible deck generation and editable deck review. Test every bracket, tie, lock and save/resume path.
- Give cups distinct identities, trophies and difficulty curves; avoid requiring grind or rare pulls to enter basic progression. Keep optional challenges optional.

## P3 — Arcade and economy
- Ball Drop: preserve physics skill, audit pin/landing distribution, perks, rare balls, payout tails, events and exploit resistance.
- Voltorb Flip: compare difficulty, cash-out strategy, coins/minute and risk; avoid dominant farming loops.
- Picross: audit puzzle validity, uniqueness, first-clear and area rewards, replay and difficulty progression.
- Quiz: verify answers, ambiguity, difficulty tiers, repeat exposure and rewards.
- Berry Picker: improve feedback, input responsiveness, variety and skill curve; compare payouts per minute.
- Fishing: improve encounter variety, timing, first-catch/repeat rewards, collection integration and progression.
- Economy: measure median and percentile rewards per minute, pack affordability, first-hour progression, repeat farming, ticket rarity and duplicate handling. Test new and mature saves separately. Do not change rates without a measured baseline and owner-approved targets.

## P4 — Adventure overhaul
- Define core loop: explore region, encounter Pokémon, collect, battle, earn progression, unlock new routes and revisit with new capabilities.
- Prototype one coherent region slice before expanding. Candidate: Hoenn (owner preference, not a confirmed decision). Define towns, routes, encounter tables, levels, biomes, weather/time, fishing, caves, trainers, gyms, rivals, story milestones, items, shops and traversal gates.
- Build versioned data schemas and import adapters for permitted sources. Prefer structured public data with verified licence or independently authored tables. If owner supplies legally obtained game files, assess format and permitted extraction locally; do not commit ROMs, proprietary binaries or unlicensed extracted assets. Record game/version, source, transformations and licence/provenance. No assumption that every game can be parsed.
- Decide how main-game species, encounters, moves and progression map to card-based mechanics. Avoid copying a main-game battle system blindly. Design meaningful exploration rewards without destabilising arcade economy.
- Add deterministic encounter generation, progression gates, quest state, save migration, map navigation, accessible controls and integration tests. Expand region by region after vertical slice approval.

## P5 — Pokémon identity and native-feeling presentation
- Audit every screen on S25 Ultra: hierarchy, whitespace, typography, navigation, touch, load time, animation, accessibility and consistency. Capture before/after screenshots.
- Define original visual system inspired by Pokémon's warmth, adventure and collection: tactile cards, route/map motifs, expressive colour, distinct area identities, playful transitions and restrained sound/haptics. Avoid generic dashboard cards, excessive pills, web overlays and dense text.
- Prototype home, collection, pack opening, battle, deck builder, cups, arcade and adventure. Get owner approval before wholesale rollout. Preserve card art and readability; use original or appropriately licensed assets.
- Build reusable components and tokens, responsive layouts, reduced-motion option, high contrast and accessible labels. Keep performance budgets and avoid unnecessary effects.

## P6 — Long-term polish
- Collection filters, set completion, favourites, discovery, search and duplicate management; pack-opening pacing and reward clarity.
- Offline reliability, backup/restore, migration, error recovery, storage usage, asset caching, startup and menu latency.
- Content pipeline for new sets and custom expansions: schema validation, artwork checks, stable IDs, alternate prints, rules tests and release checklist.
- Release gates: deterministic tests, stress suites, APK build, device smoke tests, changelog, migration review and rollback plan.

## Sequencing and acceptance
P0 is prerequisite for autonomous engine edits. P1–P5 may proceed in bounded parallel branches once baselines exist. Every task must name scope, evidence, expected behaviour, tests, measurable acceptance and rollback. Do not interpret this roadmap as approval to alter balance, visual identity or save formats without review.
