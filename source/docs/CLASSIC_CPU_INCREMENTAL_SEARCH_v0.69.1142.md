# Classic CPU incremental planning — v0.69.1142

Baseline v1141: 424 source/package hashes verified. GitHub APK workflow #1450 passed; #1451 and #1452 still in progress when inspected. Cumulative patch from v1138–v1141. Production tactics remain unchanged.

## Implementation

Under the tight adaptive Expert deadline, retain the bounded tree of successfully evaluated four-turn root lines and replies. Retain only the existing diverse line limit at the fourth-turn frontier, using synthetic simulation sessions from the same sampled worlds. Extension explores turn five from these snapshots and backs scores up through the alternating minimizing/maximizing stages. A missing retained minimizing reply invalidates that branch; never quietly discard the adversary's inconvenient reply. An extension replaces the prior result only when actual completed depth improves. Explicit standalone `planExpert` four/five-turn searches, roomy five-first retry, shared live legality, and Beginner/Intermediate/Advanced horizons remain unchanged. The continuation is private, one-use, scoped to the synchronous adaptive call, not returned in diagnostics or reused across real actions. The existing approximate beam/line restrictions mean incremental search can differ from a fresh five-turn search, especially under small budgets; no universal move/score equivalence claim.

Cumulative node budget counts only new expansions; extension report `stageExpanded` counts only fifth-turn work and `priorExpanded` reports the preceding four-turn attempt's total work (including discarded branches, not a count of reused nodes). Live Test Lab and matched runner report extension attempts/selections/new expansions. No new hidden-information access. Existing cooperative deadlines and live turn caps are unchanged; memory retention is bounded by the selected tree and node budget but has not been profiled on a phone.

## Controlled comparison

`node scripts/benchmark-cpu-incremental.cjs` (copy script to v1141 for baseline): identical two-world small position, fixed zero planning clock so node work is reproducible; wall time measured independently. 256 total node cap, width 2, one retained line, two actions per turn. v1141: 104 four-turn + 136 fresh five-turn expansions = 240. v1142: 104 + 32 incremental fifth-turn expansions = 136, 43.33% fewer. Same candidate reports, opening attach action, five actual turns, score 2.653333333333329. The one sequential timing sample (891 ms vs 428 ms) was taken under concurrent local work and is not a reliable device latency estimate. See fixed-work JSON. Six deterministic new fixtures cover exact single-line result, small budget, multiple replies, exhaustion, fresh observation isolation and deadline during upgrade.

## Matched live battle

Seed 120, loaner list, fixture 0, Expert player starting, concurrent regression workload (one deadline-sensitive repeat, not controlled strength evidence). Expert won after 25 turns again. v1141 -> v1142: selected 19/27 -> 20/27; fallbacks 8 -> 7; actual four-turn plans 9 -> 10, five-turn plans 0 -> 0; expansions 9284 -> 8884; maximum attempt 2521 -> 2519 ms; total planning 62634 -> 62624 ms. Beginner selected 28/28. **Zero incremental extension attempts in the live fixture**, so the fixed-work savings have not yet translated into live five-turn coverage. Next: reserve a real fifth-turn budget without weakening four-turn success, reduce branching cost, broaden isolated benchmark matrix and move planning off the UI thread. No strength or device latency claim.

## Validation

Full `prepare-cpu-planning-foundation.sh` passed: 543 focused tests (including six new) and 195 historical tests, zero failures, skips or cancellations. Shared version, Gradle source and 30 expansion contracts passed. No Android build/device testing performed in this environment.
