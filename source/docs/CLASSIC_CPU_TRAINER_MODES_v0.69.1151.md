# Classic CPU fixed Trainer modes and broader benchmarks — v0.69.1151

## Scope and reuse

The experimental live root adapter now recognises the already implemented, fixed public Trainer modes from `tcgp-battle-core.js` and `tcgp-battle-effects.js`: Quad Stone (`swsh12-163`, one/four); Missing Clover (`sm5-129`, `sm5-168`, one/four); Pokémon Album (`SNAP99-album`, deck/discard). The core already validates available copies/locations and resolves the effects. No gameplay rules or effects changed. The presentation labels for Quad Stone/Album are accepted only when they exactly match the audited static label for the chosen mode and are omitted from the semantic key. The exact printed card ID, hand index and mode must match a unique current legal menu entry; UID-dependent payloads, unknown labels and ambiguous matches still reject. Pending choices are resolved by the shared engine. The simulated root never supplies a live UID or hidden zone index.

Nine new fixtures use real legal menus on both sides and resolve the selected four-copy or discard-recovery effect; they also check invalid modes, unavailable four-copy moves, unknown labels, UID payloads and ambiguous matches. Missing Clover Prize handling preserves the existing different player/CPU selection behaviour. Existing direct gameplay suites: `v07579-silver-tempest`, `v07437-ultra-prism-stage12-outcomes`, `snap99-stage11` (307/307).

The benchmark CLI now accepts `--generated-type=Fairy --deck-seed=1234 --seed=122 --fixture=2 --diagnose-observations` (or another of the nine coloured Energy types). It constructs one legal Expert-policy deck, uses the same list and Energy plan on both sides, and saves the actual list and seeds. This is deck-strength-independent *within* a match, not a claim that generated decks are equal in strength across types. Aggregate reports preserve per-tier observation, hypothesis and unmapped-action categories, covered by a tenth fixture.

## Diagnostic baseline replays

These two completed matches used v1150 prior to the Trainer mapping change (temporary local diagnostic logging was removed before packaging). No observation, hypothesis or unmapped errors were observed on either side; six Expert time-limit fallbacks across both games. Psychic, old audit deck 5, seed 120, fixture 0: Expert won by no remaining Pokémon in seven turns, 8/10 plans, 2 five-turn, Beginner 7/7. Alternate Water, audit deck 2, seed 121, fixture 1: Beginner won by Prizes in 21 turns, Expert 21/25, 9 five-turn, Beginner 33/33. These are two deadline-sensitive matches, not a before/after Trainer performance comparison. See adjacent baseline JSONs. The previous unmapped Psychic Trainer action was not reproduced in this replay; these fixed modes were proactively audited instead, not claimed to resolve that exact unidentified root.

## Current release validation

Final full preparation completed successfully: 614/614 focused tests and 195/195 historical tests, plus 307/307 directly affected gameplay tests (1116 executions total). Version, Gradle source and all 30 expansion contracts passed. CI builds #1459 and #1460 were in progress when last checked; v1151 Android APK and device validation pending.

## Generated Fairy match (v1151)

Deck generation seed 1234, battle seed 122, fixture 2, actual Fairy-only Zone plan and exact deck retained in `CLASSIC_CPU_BENCHMARK_FAIRY_v0.69.1151.json`. Beginner won by Prizes in 25 turns. Expert 21/24 selections (20 four-turn and one five-turn), Beginner 32/38. No hypothesis errors. Three Expert fallbacks (two unsupported observations, one timeout); six Beginner fallbacks (five unsupported observations, one unmapped attack). Diagnostic observation samples identify `neoTrainerModifier` and `sm10GXAttack`; counts include repeated observations outside planner attempts. These two fields and exact mapping of the complex attack remain future audits. One deadline-sensitive match does not establish relative strength; this Fairy deck does not contain the newly audited Trainers and does not measure their effect on win rate. Normal tactics and deck generation unchanged.
