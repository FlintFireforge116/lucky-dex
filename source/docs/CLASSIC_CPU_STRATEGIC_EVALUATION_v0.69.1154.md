# Classic CPU strategic position evaluation — v0.69.1154

## Scope

Experimental Expert in the Classic Test Lab now opts into a bounded, symmetric strategic evaluator. Beginner, Intermediate, Advanced, legacy normal battles, deck generation, card rules and existing time/node budgets are unchanged. The offline evaluator and search retain their previous defaults unless the new boolean option is explicitly enabled. Worker transport accepts the same validated option; live action revalidation and fair-information boundaries are unchanged.

The new evaluation adds three components per side:

- `reservePressure`: 0.15 times the strongest estimated affordable reserve attack damage, capped at 120 damage (18 points). No cumulative bonus for stacking several ready reserves.
- `boardSecurity`: -12 for an Active with no Bench.
- `knockoutExposure`: when an already powered opposing ordinary printed attack is estimated to KO the Active, -12 per exposed Prize (capped by opponent remaining Prizes), -3 per invested Energy unit (capped at six), and -12 additional for an empty Bench.

These weights are provisional development heuristics, not new game rules. The threat estimate deliberately uses only ordinary printed direct damage and known Energy, with printed Weakness/Resistance, and cannot predict all modifiers, suppression, effects, evolution or Energy attachment. Actual simulated attacks and legality still use the shared engine. Ready reserve damage is a printed estimate, not a guarantee of legal damage after promotion. Both initial and intermediate positions and promotion boundaries use the chosen evaluator; retained fifth-turn extensions use the same option. No extra observations of private information are introduced.

## Tests

Six new fixtures cover reserve readiness and capped bonuses, Energy exposure, multi-Prize exposure and remaining Prize cap, symmetry/default compatibility/immutability, hidden information invariance, and a complete adaptive five-turn search with incremental reuse and shared node budget. Added to Gradle and Termux focused validation.

## Outstanding

The new weights are not yet proven to improve winning strength. Broader matched decks, multiple mirrored seeds and held-out test positions are needed; one deadline-dependent match is insufficient. Device testing of v1153 worker transport remains pending. Competitive deck builder can reuse validated strategic primitives later, while Random must preserve diversity and only apply a functional floor.

## Release evidence

636/636 focused tests and 195/195 historical tests passed (831 total); shared version, Gradle source and all 30 release parity contracts passed. GitHub #1461 and #1462 passed; #1463 (v1153) was in progress when checked. APK/device acceptance is pending.

Same Fairy deck/seed/seat replay as v1152: see `CLASSIC_CPU_BENCHMARK_FAIRY_v0.69.1154.json`. The exact 30-card list and Energy plan are identical. Expert won in 22 turns (v1152 Beginner won in 25), selected 22/23 vs 17/24, completed 17 four-turn and three five-turn plans vs 15 four-turn and zero five-turn, and fell back once vs seven times. Beginner selected 31/31, no observation/hypothesis/mapping failures on either side. Two Expert selected actions have depth zero and are not counted as completed turns. Both benchmarks were deadline-sensitive and overlapped regression work; v1153 did not produce a fresh benchmark. This is encouraging but not a controlled strength or performance result. Next: reproducible mirrored matched-deck comparisons across multiple types, same-tier evaluation ablation and device worker acceptance before changing budgets or production policy.
