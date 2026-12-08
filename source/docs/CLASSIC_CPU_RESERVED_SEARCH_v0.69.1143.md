# Classic CPU reserved search — v0.69.1143

Baseline v1142: 429 source/package hashes verified. GitHub #1451 succeeded; #1452/#1453 were still running when inspected. Cumulative from v1138. Normal battles and other tiers are unchanged.

## Implementation

The previous four-turn attempt reserved nodes but could consume the entire available time before extension. The provisional experimental live Expert envelope is now 512 nodes per attempt (previously 1024), beam width 2 (previously 3), 2 retained lines (unchanged) and 5 action levels per individual turn (previously 6). The existing 1536-node/5000 ms shared turn cap, up to three distinct attempts, 2500 ms cooperative per-attempt target, independent sampled worlds, legal mapping and matching legacy fallback remain unchanged. Tight adaptive calls opting into `reserveExtension` explicitly give the four-turn attempt 80% of remaining wall-clock time when a split is possible; the existing 25% node reserve remains. The continuation can use remaining actual time/nodes. If no initial plan exists, the existing fresh retry may use the remaining budget. If the incremental search cannot improve actual depth, keep the earlier plan. Report allocated time on opted-in attempts. Offline default profiles remain unchanged. This is not an exhaustive or guaranteed-strength improvement: narrower branching and fewer action levels can miss legal multi-step strategies, and deadlines are cooperative rather than hard limits.

## Matched live battle

`node scripts/audit-cpu-tactics.cjs --fixture=0`, loaner list seed 120, same card list and Energy plan, Expert player starting. Ran concurrently with focused regression tests; deadline-sensitive results are not controlled latency or win-rate evidence. v1142 -> v1143: Expert won in 25 -> 29 turns; planner selections 20/27 -> 29/34 (74.1% -> 85.3%); legacy fallbacks 7 -> 5; actual four-turn plans 10 -> 15; five-turn plans 0 -> 3; extension attempts 0 -> 18, selections 0 -> 3, incremental new expansions 1532; total expansions 8884 -> 9446; max attempt 2519 -> 2520 ms; total planning 62624 -> 67656 ms. The new fixture completed without unresolved actions. Beginner selected 32/32. Three five-turn plans demonstrate live extension, not consistent five-turn coverage. More turns and higher total planning time remain drawbacks. See JSON for complete benchmark evidence. Next: broaden isolated mirrored comparisons, improve branch prioritization without dropping adversarial replies, and move expensive work off the UI thread before normal-battle integration.

## Validation

Three new regression fixtures cover explicit time/node reserve, interrupted search accounting, flag validation and preservation of default offline behaviour. Full `prepare-cpu-planning-foundation.sh` passed: 546 focused and 195 historical tests, zero failures, skips or cancellations. Version, Gradle source and 30 shared expansion contracts passed. No Android build or physical device test in this environment.
