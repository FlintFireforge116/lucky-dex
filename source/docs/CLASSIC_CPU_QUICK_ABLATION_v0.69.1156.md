# Classic CPU quick ablation — v0.69.1156

Adds an explicitly selected reduced-work `quick` profile for node-only offline Expert evaluation ablation. Both policies receive the same 128-node per-search/per-turn cap and one attempt per turn; the existing 4–5-turn requested horizon, sampled worlds, legality, information restrictions and same-tier legacy fallback remain. Default live Expert retains 512 nodes per attempt, 1536 per turn, three attempts and wall-time limits. The reduced profile may use legacy decisions more often and is not a measurement of full Expert strength.

Example:

```sh
node scripts/audit-cpu-tactics.cjs --mode=evaluation-ablation --lower=Expert --higher=Expert --node-only --profile=quick --max-actions=12 --deck=loaner --seed=120 --diagnose-observations
```

`--max-actions` is validated from 1 through 1200. Reports include profile and action cap; action-capped matches remain unresolved (CLI exits nonzero), never count as wins. Schema 3. No UI or deck generation changes. Three regression tests cover mode validation, exact symmetric task configuration, unchanged default budgets, deterministic capped replays and unresolved outcomes.

## Measured evidence

Four seat/start permutations for each of loaner and generated Fairy (deck seed 1234), match seed 120, 12 committed actions per match. See paired JSON reports. All eight reached the action cap: loaner turn 6–7, Fairy turn 2. Every side had five prizes remaining. No strength conclusion; neither policy secured a prize in these openings. Each policy selected 16/16 attempts (15 five-turn, one four-turn), used 2048 search nodes across eight matches and had zero observation/hypothesis/mapping errors or planner fallbacks. Cap skips still cause legacy actions, and a selected depth is not proof of good strategy. Summed elapsed wall time across both batches ~43.4 seconds, with concurrent testing; not a controlled full-vs-quick timing measurement. CI #1464 and #1465 in progress on check. Android worker/device acceptance pending.

Next: extend full-match bounded comparisons where feasible; audit existing deck optimizer's unequal candidate seeds and incomplete-playtest scoring before sharing strategic primitives with Competitive. Preserve Random diversity and hard functional rules.

Release validation: 644/644 focused + 195/195 historical = 839/839 tests; version, Gradle and all 30 expansion parity contracts passed.
