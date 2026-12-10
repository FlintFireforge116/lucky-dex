# Classic CPU recovery telemetry and first completed matched trials — v0.69.1214bi

Baseline: supplied v1214bf plus applied BG and BH patches. Test Lab experimental planning remains opt-in. This release changes diagnostics, not tactical decisions, search limits, game rules or Android version fields. Current GitHub CI/APK/device not checked.

New aggregate counters: `recoveryAttempts` counts non-incremental narrow retries; `recoveryExpanded` includes narrow retry and its extension work; `recoverySelections` counts legal mapped recovered moves, not every retry that produced a simulated candidate; `timeCutSearches` counts cooperative adaptive cuts even if an action was selected. Watchdog, stale observation and hypothesis failures remain separate fallback categories. No sampled card identities or lines are sent over the worker boundary. Actual depth remains authoritative (early terminal positions may end before the requested horizon). CLI exits nonzero if any outcome is unresolved, including turn-limit decisions.

## Results

Real shared engine and legal actions; identical loaner cards and Fire/Fighting energy plan, seed 120. Raw JSON is retained alongside this document. Commands from `source/`:

```
node scripts/audit-cpu-tactics.cjs --mode=experimental --lower=Beginner --higher=Expert --coverage --seed=120 --fixture=0
node scripts/audit-cpu-tactics.cjs --mode=evaluation-ablation --lower=Expert --higher=Expert --node-only --profile=quick --coverage --seed=120
```

Full default-budget headless match, fixture 0: Expert player seat starts and wins by Prizes after 23 individual turns and 64 actions. 25 Expert attempts: 23 mapped selections (one forced), two time-limit fallbacks; three additional budget skips. Actual achieved depths: 0:3, 3:1, 4:6, 5:13; 19/22 non-forced planned decisions reached four or five. 17 adaptive time-cut searches, two reduced-breadth retries (102 expansions total), neither selected. Beginner: 26/26 selections, 23 at one turn, three at zero. Headless maximum Expert attempt 2524 ms and turn 5025 ms reflect cooperative checks and concurrent host workload; not strict wall limits or mobile timings. One fixture cannot establish a win rate.

Quick offline same-tier evaluation ablation: four seat/start permutations, all finished by no Pokémon remaining, strategic evaluation 3 wins versus baseline evaluation 1. Both sides used risk-aware search and same 128-node/one-attempt-per-turn cap, not full live Expert. Strategic selected 66/66 attempts, 55 at four/five turns, 26 cap skips; baseline selected 65/65, 49 at four/five, 21 cap skips. Strategic one narrow retry and selection, baseline two and two. No observed hypothesis or mapping failures. Node-only clock means no timing comparison. Same deck and one seed are correlated; no broad strength conclusion, nor an isolated test of BH against BG. Actual match evidence indicates time-cut cost and broader archetype validation should be prioritized.

Validation: 6 new + 51 related tests across recovery, coverage, matched benchmarks, quick ablation and dedicated worker, all passed. Gradle source and 30 release parity contracts passed. Full APK and current CI unverified.
