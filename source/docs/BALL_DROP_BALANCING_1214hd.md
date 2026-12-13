# Ball Drop 1214hd — balancing pilot

Baseline: 1214hc. Matched 8 seeds per event/chassis cell (24 cells; 192 runs per configuration). Forced equal event representation, not natural rarity. Actual simulation, pickups, perks, chain and prize resolver; stub successful card/booster grants, no actual collection/profile or rank bonuses. Randomized seeded aim, charge, nudge and perk choice; not an optimal player. Frame timing is a fixed 16 ms clock with 2 ms substeps; asynchronous grant completion is modeled at end of each drop.

Changes: planned combo probability 50% → 75%; guaranteed pair assigned to nearby non-Warp special positions. Chain thresholds 5/8/12 → 5/7/9, same 50/100/200 coin bonuses. End-run physics counters and reproducible audit script. No coin/booster reward table, event weights, or chassis physics changes.

| Metric | hc | hd |
|---|---:|---:|
| Runs | 192 | 192 |
| Balls landed | 1015 | 1022 |
| Manual drops | 655 | 669 |
| Bonus balls | 360 | 353 |
| Watchdog assists | 0 | 0 |
| Forced landings | 0 | 0 |
| Combos | 22 | 70 |
| Chain bonus drops | 71 | 74 |
| Master chains | 0 | 2 |
| Mean raw coins | 727.27 | 676.04 |
| Mean cards | 0.5 | 0.6 |
| Mean boosters | 0.18 | 0.2 |
| Longest flight (seconds) | 14.88 | 14.88 |

## Final pilot by machine

| Machine | Runs | Mean raw coins | Mean cards | Mean boosters | Combos |
|---|---:|---:|---:|---:|---:|
| standard | 32 | 556.88 | 0.22 | 0.13 | 11 |
| shinyFrenzy | 32 | 894.38 | 0.22 | 0.13 | 11 |
| distortionWorld | 32 | 524.44 | 0.41 | 0.09 | 4 |
| jackpotFever | 32 | 618.41 | 1.28 | 0.34 | 11 |
| metronomeMadness | 32 | 573.81 | 0.59 | 0.19 | 7 |
| multiballMadness | 32 | 888.31 | 0.91 | 0.34 | 26 |

## Final pilot by launch chassis

| Chassis | Runs | Mean raw coins | Pickup collection rate | Combos |
|---|---:|---:|---:|---:|
| pokeBall | 48 | 652.38 | 48.1% | 18 |
| heavyBall | 48 | 768.79 | 65.7% | 16 |
| sportBall | 48 | 649.1 | 58.3% | 13 |
| lureBall | 48 | 633.88 | 53.7% | 23 |

Interpretation: more combinations in this pilot, but Master remains rare; small matched sample is not definitive evidence of optimal balance. Rare event coin-only earnings vary and cards/boosters are reported separately. No evidence of physics failures in these samples. Real Android rendering, timing, player strategies, reward grants, and long-term economy remain to validate.

Run from repository root:
```sh
node source/scripts/audit-ball-drop.cjs --runs-per-cell 8 --seed 1214 --out ball-drop-audit.json
```
Increase runs per cell for a larger audit. The full pilot is intentionally not an APK prerequisite; the small deterministic audit regression is included in Gradle.
