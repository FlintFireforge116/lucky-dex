# Classic CPU matched-deck benchmark — v0.69.1139

Baseline v0.69.1138, uploaded GitHub source commit `32be337c1c5a86741787b642fc49c51d387607c1`; packaged source verified (415 files), GitHub APK workflow #1449 completed successfully. v1139 APK/device not tested here. Production tactical policy unchanged; Test Lab and headless experimental sessions only.

## Changes

- `tcgp-battle-core.js`: independent knowledge observers per seat; one committed action journal, separate packets, per-audience private reveal filtering, callback failure isolation, independent unsubscribe. Same-viewer duplicate remains rejected. No engine rules or RNG changes.
- `tcgp-battle-planning.js`: independent viewer-specific trackers and opt-in sessions; actual legal menu mapping unchanged. Preserve publicly visible `lastHandEnergyType`, `lastHandEnergyAttachedTurn` and `lastRetreatedTurn`, validate type and nonfuture counters, require paired attachment fields. Real attachment and retreat regression, sampled state preservation and invalid-value rejection. These are read by Sand Sonic and retreat-dependent damage effects; no change to printed attack rules. Unknown fields still fail closed. Record depth histogram, fallback reasons and total latency, including zero completed turns at an early terminal or promotion boundary.
- `tcgp-battle-ai.js`: shared safety wrapper accepts a player-side experimental policy only when explicitly tagged for that seat and tier. Existing ordinary battle and default opponent behavior preserved. Both planners see only their own legitimate observations, own deck and independently sampled enemy hypotheses.
- `scripts/audit-cpu-tactics.cjs`: reuses existing `audit-deck-battles.cjs`, actual legal actions and engine. Identical deck and Energy plan, four mirrored seat/start configurations per seed. Supports experimental tier-v-tier, legacy tier-v-tier, and same-tier experimental-v-legacy comparisons. Turn limits and interrupted matches count as unresolved. Reports selection coverage, fallback reasons, achieved depths, wall time, expanded branches, game outcomes and existing setup metrics. Real-time deadline sensitivity means seeds alone do not guarantee identical outcomes across machines.

## Observed results

Loaner deck, seed 120, same Fire/Fighting Energy plan for both seats. Four preliminary games with two observers but before the three public history fields were admitted: Expert 2 wins, Beginner 2 wins, all four finished by Prizes. Expert selected 1/58 attempts (55 unsupported observation, 2 time-limit); Beginner selected 4/136 (132 unsupported observation). Legacy control with same deck/seed and four permutations: 2 wins each, all finished. Thus the early results do not establish tactical strength. Raw aggregate and match records retained in `CLASSIC_CPU_MATCHED_BENCHMARK_v0.69.1139.json`.

After the history fix, repeated fixture 0 (Expert player seat, player starts) finished in 29 individual turns, 83 actions, Expert won on Prizes. Expert: 15/15 selections, 0 fallback, 14 selections at 5 completed turns and 1 at 0, 8,696 simulated expansions, 69,600 ms cumulative planning and 5,070 ms maximum single attempt. Beginner: 34/34 selections, 0 fallback, 26 at 1 turn and 8 at 0, 1,142 expansions, 9,079 ms cumulative and 550 ms maximum. Expert made 37 ordinary battle decisions, Beginner 34; unattempted Expert actions used legacy policy after per-turn attempt cap. All times are local container observations, concurrent regression load, not Android benchmarks. One post-fix game is evidence of improved coverage on that fixture, not a win-rate estimate or complete catalogue coverage. Remaining work: more mirrored and held-out matches, other tiers and same-tier controls, unsupported-state classification, performance and replanning before production enablement. No device acceptance claimed.

## Run

From `source/`:

```sh
node scripts/audit-cpu-tactics.cjs --seed=120
node scripts/audit-cpu-tactics.cjs --seed=121 --lower=Intermediate --higher=Advanced --deck=0
node scripts/audit-cpu-tactics.cjs --seed=120 --mode=same-tier --lower=Expert --higher=Expert
node scripts/audit-cpu-tactics.cjs --seed=120 --mode=legacy
```

`--fixture=0` through `3` runs one seat/start permutation. `--deck=loaner` (default) or saved audit row index. Results written to stdout; progress summaries to stderr. Exact seed, deck and configuration included in report. Same-tier mode treats the higher label as experimental, not a stronger deck. Full four-game matrix may take several minutes; never claim these local timings reflect mobile performance.

## Validation

13 new tests in `v08139-cpu-matched-benchmark.test.cjs`; full focused preparation 527/527, historical 195/195, total 722 executions, no failures or skips. Shared release version, Gradle source structure and 30 expansion release parity contracts passed. Both local preparation scripts and Gradle CPU planning gate include the new tests. No APK/device build claimed.
