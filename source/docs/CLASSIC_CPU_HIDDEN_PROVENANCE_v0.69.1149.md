# Classic CPU remembered Energy and Ability compatibility; Fairy optimizer — v0.69.1149

The original 30-card deck excludes Basic Energy. When the knowledge ledger legitimately remembers a Basic Energy identity in a hidden hand or ordered deck prefix, preserve that identity in the sampled zone but exclude it from the original-deck multiset. Unexplained hidden surplus still fails closed. This does not recover unseen identities, flags or actual order; per-reference flags in remembered hidden zones are not represented in existing knowledge events, so hypothetical refs do not claim to reproduce actual `zoneGenerated` values. Further flag-sensitive provenance and unobserved surplus modeling remain outstanding.

Same-turn Ability ledger entries for departed Pokémon visible in discard/lost zone or the observer's own hand can be mapped to those zones' synthetic reference UIDs (which the ordinary engine preserves when a card is put back in play). Unknown, hidden and unsupported references still fail closed. Expired entries remain ignored. Extend root matching to ordinary printed activated Abilities using exact public source/target indices and Energy type only. Private UID and complex choice payloads remain excluded; a unique matching live legal action is mandatory. No actual hidden zone reads or live RNG access. Normal battle tactics remain unchanged.

## Deck optimizer

Dot independently reported that Compare multiple deck plans omitted Fairy `Y` from attack affordability. Reproduced in the inspected v1148 code. Replace the duplicate type-symbol table with the Classic catalogue's `ENERGY_CODE`; use the configured Energy types from the existing synergy context and keep Pocket behavior. Whimsicott xy10-71 Light Steps gives +11 tempo with Fairy or Grass/Fairy and zero with Psychic or no configured Energy. Cottonee and Pocket regression cases also pass. Dot's exploratory 12-roll comparison changed 8/12 selections after correcting Fairy; Mega Gardevoir appeared in 5/12 either way. These frequencies are user-supplied, not independently replicated. Supporting-family repetition is a separate Phase 3 diversity issue. No change to Random's functional diversity policy or Competitive strategic direction.

## Validation

Nine new CPU fixtures plus three Fairy optimizer fixtures passed targeted testing. Earlier optimizer run 12/12. GitHub APK #1458 (v1148) completed successfully; v1147 #1457 failed at Gradle network setup, not TCG tests. v1149 APK/device testing pending.

## Matched deck replay

Seed 120, Water deck index 0/fixture 0 and Psychic deck index 5/fixture 2, same exact decks as v1148. Both completed normally. Water Expert won in 15 turns, 10/19 selections (v1148 12/17), two four-turn and one five-turn selections, four timeout and five unsupported-hypothesis fallbacks. Water Beginner 18/26 (previously 15/21); eight physical-count rejections, no unmapped Ability actions (previously two). Psychic Beginner won in seven turns; Expert 6/7 (previously 6/6) with three four-turn plans, one timeout; Beginner 12/13 with one unmapped Trainer root. Neither match had unsupported observation rejections. Combined Expert selection 16/26 (61.5%) versus 18/23 (78.3%); no strength claim. Deadline-sensitive and different action paths. Unknown hidden surplus is now the main hypothesis blocker in Water, not an excuse to inspect hidden identities. Next: auditable public supplemental-card counts/visibility transitions and safe hypothesis sampling; audit the remaining exact Trainer root. See paired JSON for actual results.

Final full release preparation passed: 595/595 focused and 195/195 historical tests (790 total, no failures/skips); version, Gradle source, and all 30 shared expansion contracts passed.
