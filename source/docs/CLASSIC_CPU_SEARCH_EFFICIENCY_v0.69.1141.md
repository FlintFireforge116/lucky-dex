# Classic CPU search efficiency — v0.69.1141

Baseline v1140: 419 source/package hashes verified. Prior APK runs #1450 and #1451 were still running at inspection; v1138 #1449 passed. Cumulative patch can apply to v1138 through v1140. No deck difficulty, game rules, production tactical policy or UI activation change.

## Changes

- Profiling identified the shared Ability-suppression and continuous-modifier predicates as major costs. Reuse printed subject metadata only within each read-only predicate invocation; no cache of a dynamic suppression/modifier result and no cross-action cache. Short-circuit absent Stadium and null/empty card lookup paths. Shared engine applies this efficiency improvement to both normal and synthetic battles. Never remove any rule checks for active effects or bypass the engine.
- Under a deadline of 2500 ms or less, adaptive Expert prioritizes four-turn search using up to 75% of the node budget (unless too small to split); it has access to the remaining wall time and may upgrade to five with unused nodes/time. Keep the four-turn candidate if the upgrade fails or completes fewer actual turns. Under roomier budgets, preserve five-first order and reserve 35% of nodes and roughly 35% of remaining time for a four-turn retry. Terminal and pending-promotion boundaries remain explicitly measured, never reported as completed future turns. Existing `fourTurnFallback` counts selected four-horizon searches relative to requested horizon 5, not necessarily four completed turns or a five-first retry. Same-tier fallback remains enabled. Deadline remains cooperative and synchronous.

## Measured results

Fixed-work sequential comparison on the same host (unprofiled; one run each): 7179.86 ms -> 5661.20 ms, 21.15% faster; all 1024 expanded simulated actions and entire five-turn report exactly identical. Reproduce with `node scripts/benchmark-cpu-fixed-work.cjs` on each source version (copy the script to v1140 for baseline). A one-off deterministic differential comparison against the original effect module covered 100 sampled Classic boards and 2400 suppression/continuous modifier queries; zero mismatches. This is limited sampling, not exhaustive card interaction equivalence. See fixed-work JSON evidence.

Same loaner list, seed 120, Expert player starting (one repeat game per release, concurrent regression workload during both, deadline-sensitive trajectories):

| Metric | v1140 | v1141 |
|---|---:|---:|
| Expert planner attempts | 28 | 27 |
| Selected decisions | 10 | 19 |
| Same-tier fallbacks | 18 | 8 |
| Actual completed 5 turns | 7 | 0 |
| Actual completed 4 turns | 0 | 9 |
| Actual completed 3 turns | 0 | 6 |
| Actual completed 0 turns | 3 | 4 |
| Simulated actions | 7062 | 9284 |
| Longest search attempt | 2546 ms | 2521 ms |
| Total Expert planning | 63459 ms | 62634 ms |
| Turns to Expert victory | 27 | 25 |

Beginner selected 28/28 with no fallback. Expert peak turn time 5025 ms and peak turn expansions 926. Expert now makes more usable planner selections in this fixture, but sacrifices five-turn depth under the tight budget. No claim of stronger play from one game; no device latency guarantee. Next: reuse a completed four-turn search frontier when extending to five, or optimize shared rule queries further without stale state; isolate timing measurements, broaden mirrored/held-out benchmarks, and move planning off the UI thread before production activation.

## Validation

Five new fixtures cover tight four-turn prioritization, no false depth under time cutoff, reserved four-turn retry, changing printed card / expiring suppression / Stadium removal, and absent card lookup. Additional historical suppression/Stadium/Tool regression suites (BREAKpoint and Steam Siege) 40/40 passed. Full focused suite 537/537 passed. APK and device tests not run.

Final preparation: 537/537 focused + 195/195 historical = 732/732, plus 40/40 additional historical effect tests = 772/772 executions; no failures or skips. The strengthened five-test fixture also passed separately. Shared version, Gradle structure and 30 release parity contracts passed.
