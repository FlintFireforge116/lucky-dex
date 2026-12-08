# Classic CPU Expert replanning — v0.69.1140

Baseline v1139, SHA-256 manifest verified before modification. Cumulative patch includes v1139 files so it can also be applied to the uploaded v1138 source. Production tactics, card rules, deck strength and rewards unchanged. Test Lab experimental policy only.

## Changes

- Expert can make up to three planning attempts at distinct action counts per turn (formerly one). Each attempt takes a fresh fair observation and independent seeded hypotheses; never replay hypothetical action sequences or consume the real battle RNG. Repeated inspection does not spend another attempt. The shared AI safety wrapper still owns legal-action validation, loop recovery and same-tier fallback.
- Provisional limits: 1,024 simulated actions and cooperative 2,500 ms per attempt; 1,536 simulated actions and cooperative 5,000 ms cumulative per turn. Time spent obtaining observations and sampling is deducted from remaining time. Forced unique classified actual legal actions on supported observations require zero simulated actions and record zero completed turns. No hard real-time promise: setup and individual engine operations can cross a cooperative deadline; search remains synchronous.
- Added replan-attempt, cap-skip, budget-skip and peak per-turn time/expansion diagnostics; the benchmark aggregates totals and maxima correctly. Existing Intermediate/Advanced search budgets and Beginner policy are unchanged.

## Measured comparison (same loaner list, seed 120, Expert player seat starting)

| Metric | v1139 | v1140 |
|---|---:|---:|
| Expert ordinary battle decisions | 37 | 34 |
| Planner attempts | 15 | 28 |
| Planner selections | 15 | 10 |
| Five completed turns | 14 | 7 |
| Planner fallbacks | 0 | 18 (time-limit) |
| Replan attempts | not tracked | 14 |
| Budget skips | not tracked | 6 |
| Maximum attempt latency | 5070 ms | 2546 ms |
| Cumulative Expert planning time | 69600 ms | 63459 ms |
| Expert simulated actions | 8696 | 7062 |
| Winner | Expert (29 turns) | Expert (27 turns) |

v1140 Beginner selected 32/32, zero fallback. Expert peak turn time 5014 ms and peak turn expansions 844. Both benchmark runs had concurrent regression work, not controlled hardware profiling; timing and game trajectories are deadline sensitive. Raw v1140 output retained in accompanying JSON. This is a clear latency/coverage trade-off, **not a tactical strength or five-turn coverage improvement**. The shorter deadline increased same-tier legacy fallback substantially. Do not enable this configuration in production. Next: reserve a meaningful shorter-horizon search window, reduce synthetic transition cost, compare alternative budgets under isolated load, and move expensive work off the UI thread before tuning strength across matched and held-out deck matrices. Do not hide time-limit failures or lower the claimed horizon.

## Validation

Five new regression fixtures cover replanning after real attachment, classified forced root, fail-closed unsupported root, observation/sampling time accounting and budget reset, plus aggregate statistics. Updated existing turn cap expectation (1 to 3). Targeted previous live-tier and matched benchmark suites: 23/23; new fixtures: 5/5. APK and Android device testing not run.

Final preparation: 532/532 focused and 195/195 historical tests passed (727 total), no failures or skips. Shared version, Gradle source structure and 30 expansion parity contracts passed.
