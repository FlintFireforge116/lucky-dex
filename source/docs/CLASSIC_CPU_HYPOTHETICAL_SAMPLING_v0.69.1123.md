# Classic CPU hypothetical sampling — v0.69.1123

Baseline v0.69.1122: packaged source verified (414 files, 30 release parity contracts). GitHub runs for v1120, v1121 and v1122 were in progress when checked; apply this incremental patch only after v1122 builds.

## Offline sampling API

`sampleScenario(observation, prior, seed)` in `tcgp-battle-planning.js` accepts only an issued observation and independent nonzero 32-bit seed. `prior = {ownDeck: [...ids], opponentHypotheses: [{deck: [...ids], energyTypes: [...types], weight: 1}]}`. The caller must provide the CPU's legitimately known original deck and public-prior opponent hypotheses; never pass the player's real deck or hidden-zone arrays. No live caller added. Candidate deck lists use the existing Classic validator, not a new rules engine; no ownership/format-specific rules beyond that validator are claimed.

- Reserve every visible physical card (evolution stack, Special Energy, Tool, temporary Trainer, discard, Lost Zone, face-up Prize, own hand), and opponent known hand multiplicities and ordered top-deck prefix. Use exact print IDs. Reject inconsistent zone counts and missing copies. Known own hand is not counted twice. Generated/foreign physical refs and unsupported stacks fail closed.
- Filter incompatible hypotheses; select among remaining candidates using supplied positive integer weights (not a calibrated posterior). Bounded 256 candidates. Independently seeded deterministic shuffle allocates the remaining multiset to hidden hand, deck and Prize positions; preserve the remembered top prefix. Check the resulting scenario with the existing strict materializer. Do not mutate the observation, prior or live match. No live RNG consumption.
- Own Energy preview and remaining supply length are preserved; unknown tail is sampled from own known types. Opponent Energy types are assumptions from the candidate and remaining supply is estimated as 240 minus turns taken. Tail composition is approximate; extra draws/returns and exact balanced queue composition are not reconstructed. No real hidden Energy metadata used.

## Limits / next work

No automatic public-evidence hypothesis generator, no live search or tactical scoring, no inferred opponent deck type probability calibration. Caller provenance must be enforced before live wiring: the API cannot tell whether a supplied candidate secretly originated from a private deck. Cross-side card movement, generated physical cards and unclassified state can make exact conservation impossible; fail closed, do not force fictional legal scenarios. The existing observation and memory event coverage remains incomplete. Next: public prior generation and evaluator; integrate only once fair information, simulation coverage and bounded search tests pass. Do not infer actual opponent decisions from hidden future sampled draws; policies must use their own allowed perspective.

## Validation

14/14 new targeted tests; final v1123 focused preparation first batch 350/350, zero failures/skips, including all previous planning, safety, Crown Zenith and dependency regressions. Version and Gradle structure checks and 30 shared release parity contracts passed. Additional historical batch was interrupted by environment timeout in final v1123 run; no full historical or APK/device pass claimed. New test registered in Gradle planning gate and both preparation scripts.
