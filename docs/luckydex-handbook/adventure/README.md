# Adventure handbook — baseline and reconstruction

Baseline: supplied lucky-dex-main-1.zip (pre-lm). This is documentation only. Historical design documents are not proof of current runtime behavior. No external source was fetched or gameplay tests run.

## Existing systems
- adventure-regions.js registers nine regions; Kanto (Red/Blue), Johto (Gold/Silver), Hoenn (Emerald) are populated; six later regions deferred. Historical region source notes identify 27 stages, 24 gyms, 12 Elite Four and three champions. Curated encounter pools combine methods and editions; do not call them exact probabilities.
- adventure-journeys.js defines authored travel sections and detours. adventure-regional-engine.js generates seeded nodes and league progression; chapter cap min(50, 8 + 4 * chapterIndex). Preserve existing campaign and rewards until migration is tested.
- adventure-model.js defines legacy destinations: Viridian Wilds rank 1 levels 2–8; Mt. Moon rank 3 levels 6–14; Lavender rank 5 levels 10–20; Seafoam Islands rank 6 levels 10–20; Cinnabar Crater rank 10 levels 16–28. Do not confuse these with canonical maps.
- adventure-progression.js: level 1–50, XP threshold 80 + 30 * level, four equipped moves maximum; normalize pending moves and TM compatibility; preserve collection and journey move separation (historical design requirement).
- Existing battle, fishing, wild hunt, authored events, activity shell and location flow modules are separate. Preserve their contracts; inspect implementation and tests before modifying. Historical fishing design specifies cast, wait, bite, tension contest, then wild encounter; verify current behavior before changing.

## Canonical data already present
FireRed and LeafGreen snapshots each contain 132 records, 124 map IDs, 2176 slots, 113 species. Land 113 tables; surf 50; rock smash 14; each rod 50. Keep source slot order, duplicate species slots, inclusive levels, conditional weights, edition and variant IDs. sourceRate is not a direct encounter probability. The pinned importer and source provenance are in ADVENTURE_CANONICAL_DATA_V1.md. World snapshot contains 425 maps, 43 groups, 120 connections, 1294 warps, including 19 dynamic and 37 self warps. Do not expose technical maps, unresolved destinations or alternate encounter variants as accessible gameplay. The snapshots are not evidence of live integration.

## Permanent design constraints
Keep LuckyDex identity, not a ROM recreation. Do not copy dialogue, music, tiles or original code into new content; review source and distribution rights. Keep source facts separate from adaptation and unknowns. No runtime network dependency. Preserve existing saves, captures, shinies, moves, badges, records, currencies and claimed rewards. No mandatory exact-species gates; offer broad party capabilities and alternative routes. No fabricated canonical records. No automatic reset or duplicate reward on migration. Maintain mobile usability and offline operation.

## Proposed reconstruction (not implemented)
1. Inventory and migration: enumerate actual save fields, versions, active encounters, claims and IDs; snapshot representative saves and build idempotent migration tests. Keep legacy campaign playable behind a separate entry until parity.
2. Data contract: verify pinned imports, add independent provenance for trainers, items, shops, gifts, static encounters, gates and progression flags. Choose FireRed as primary Kanto reference and LeafGreen as explicit alternate; this is a proposal consistent with existing data contract, not a user-approved edition lock. Import only factual data needed for gameplay. Never infer gates from topology alone.
3. World graph: map raw IDs to authored destinations, floors and directed connections; classify technical maps and dynamic warps; define explicit traversal conditions and return paths. Validate reachability from Pallet Town to league, no softlocks, no inaccessible required items. Keep optional locations distinct from mandatory routes.
4. Vertical slice: Pallet Town, Route 1, Viridian City, Viridian Forest and Pewter City; integrate weighted encounters, capture, trainer encounters, healing, exploration, and Brock milestone. Test offline, on mobile and with migrated saves before expanding. Use existing battle engine unless measured defects justify targeted changes.
5. Regional progression: add gyms, rival encounters, quests, optional discoveries, shops, inventory and travel unlocks. Define repeatability and reward IDs; preserve meaningful choice, avoid mandatory repetitive battles. Backtracking should be useful. Implement Kanto fully before importing Johto/Hoenn at equivalent fidelity; later regions only after validated adapters.
6. Battle and party audit: verify damage, type interactions, status, moves, capture, fainting, switching, XP, evolution and TM behavior against actual code. Document intentional homebrew deviations; do not silently import main-series rules. Distinguish collection progression from journey scaling. Add deterministic fixtures and edge cases.
7. Activities: integrate fishing rods, surf, rock smash and other capabilities with location-specific tables; retain existing activity records. Expand party interactions, secrets, puzzles and recurring characters; provide alternatives for missing capabilities.
8. Rewards: distinguish repeatable and first-clear rewards; test settlement exactly once, compare active-minute earnings with arcade/cups, and avoid forced grinding. Do not set new payouts before calibration.
9. Presentation: region map, location scene, party, journal, inventory and battle as coherent game screens. Named locations should have mechanical identity, not only backgrounds. Test landscape/portrait as appropriate and Android touch/back behavior.
10. Release gates: deterministic import verification, graph reachability, save migration twice, interrupted battle/capture/reward recovery, old save regression, offline APK smoke test, measured latency, full suite. Roll out in small reversible patches; update handbook each time.

## Open questions
Exact latest lm runtime integration; full save schema and migration mapping; canonical trainer/item/gate import coverage; final edition selection; exploration pacing and reward calibration. Do not mark these complete until evidence exists.

See source-index.json and canonical-inventory.json for navigation and exact snapshot metadata. Historical source documents are preserved in references/ with original wording; they may describe superseded plans.
