# Classic CPU public priors and board evaluation — v0.69.1124

Baseline v0.69.1123. This is an incremental offline planning foundation, not a live CPU tactical-policy change.

## Public-evidence prior generation

`publicHypotheses(observation, seed, count=6)` accepts only an issued observation, independent nonzero 32-bit seed, and a requested 1–16 candidates. It reserves public physical cards and remembered hand multiplicities/top-deck prefixes using the same evidence accounting as `sampleScenario`. Unclassified generated/transferred cards or incompatible physical counts fail closed. Candidates use the public Classic catalogue, biased toward observed families, compatible printed types and observed sets, plus generic draw/search/switch/healing and Special Energy support. Candidate fill has a bounded attempt budget; canonical Classic legality validation is mandatory, duplicates removed, and fewer than the requested number may be returned if necessary. Each hypothesis has unit weight. Observed Basic attachments and printed attack costs inform hypothesized Energy Zone types, not the real private Zone. No actual opposing deck, ownership, hidden zone arrays or live RNG are inputs. Use `sampleScenario` to materialize any candidate with a legitimately known own original deck list.

This is a heuristic prior, not a calibrated posterior or a reliable reconstruction of the opposing deck. It is not the eventual Phase 3 functional generator; it does not establish every evolution, Trainer, Special Energy or restricted-format dependency. Energy assumptions are approximate; mixed types may be overrepresented. No live call to publicHypotheses added.

## Initial evaluator

`evaluatePosition(observation)` scores an issued observation using public prize progress, remaining printed HP, hand/deck counts, attached Energy, typed printed-cost attack readiness, potential printed attack damage, and evolution stack size. Score is own minus opponent, with auditable component breakdown and `approximate:true`. The simple static estimate includes base-set DCE, sleep/paralysis, confusion discount and an opponent-Prize threshold requirement; it is not attack legality, exact damage, or general effect evaluation. It ignores most Special Energy providers, Ability/effect modifiers, weakness/resistance, future counterplay, and costs other than printed Energy. Weights are provisional. Attack pressure means readiness potential, not permission to attack on a particular turn.

`simulate(...).evaluate(viewer)` scores the synthetic public board, supports either perspective, returns terminal win/loss scores, and requires pending choices to resolve before ordinary evaluation. It projects only relevant public features even when simulation actions add ordinary bookkeeping. This does not loosen the strict live observation/materialization boundary. Evaluation neither modifies the synthetic match nor the live match. No strategic search or live CPU decision wiring yet. Next: bounded current-turn sequence search with legal actions, effect choices, budgets, and fair fallbacks; broaden exact effect coverage and tune the evaluator before multi-turn search.

## Validation

13/13 new tests; 363/363 focused regression executions and 195/195 additional Unbroken Bonds/Destined Rivals historical outcomes (558 total, no failures/skips), full `prepare-cpu-planning-foundation.sh` completed. Shared version check, Gradle source structure and 30 release parity contracts passed. New tests included in Gradle planning gate and both preparation scripts. GitHub runs v1120–v1123 were in progress when checked; apply only once v1123 builds. No Android APK or device test claimed.
