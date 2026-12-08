# Classic CPU evaluation ablation — v0.69.1155

## Scope

The offline benchmark supports `--mode=evaluation-ablation --lower=Expert --higher=Expert`. The higher label uses v1154 strategic evaluation; the lower label uses the previous evaluator. Both use identical Expert planning horizons, candidate limits, two sampled worlds, action ordering, risk-aware investments, attempt/node caps and same-tier legacy fallback. Neither sees the other's hidden cards. The existing production/Test Lab defaults are unchanged. The session override is strictly boolean, explicit and Expert-only.

The optional `--node-only` flag is restricted to this ablation mode. It freezes the synchronous planner clock for each decision and restores the previous clock in a `finally` block. This deliberately removes deadline differences, retaining node/attempt limits. Planner time statistics become zero; actual elapsed wall time is recorded separately and is not a controlled performance measurement. This is an offline diagnostic, not a mobile configuration or proof of device performance. Results remain dependent on finite search, sampled worlds and the seed/deck selection. Both sides use independently seeded public observations, not identical hidden knowledge.

The existing four seat/start permutations remain available. Example:

```sh
node scripts/audit-cpu-tactics.cjs --mode=evaluation-ablation --lower=Expert --higher=Expert --node-only --deck=loaner --seed=120 --diagnose-observations
```

`higher` and `lower` are report labels, not differences in tactical tier. Turn limits and incomplete matches are unresolved, not wins. The original benchmark modes retain wall-time defaults and existing behavior. The report schema is now 2 and includes each match's evaluation assignment and clock mode.

## Regression coverage

Strict option validation, identical deck lists and mirrored seat/start permutations, both Expert sessions enabled, node-only restriction and restoration, shared caps, deterministic short replay excluding elapsed wall time, and exact equality of issued task configurations except the strategic-evaluation flag.

## Release evidence

641/641 focused and 195/195 historical tests passed (836 total); version, Gradle source and all 30 expansion parity contracts passed. GitHub #1463 (v1153) passed; #1464 (v1154) was running when checked. The first full node-only loaner match (seed 120, fixture 0) did not finish within this development pass and was terminated; the planned second fixture (2) was not run. No completed ablation match or win-rate result is claimed. Short deterministic capped replays and exact issued-task configuration comparison passed as regression tests. Full mirrored multi-type/seed ablation remains outstanding; measure runtime separately and consider bounded benchmark batches. Device worker acceptance remains pending.
