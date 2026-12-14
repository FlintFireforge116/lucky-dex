# Arcade economy pilot — 1214ib

User feedback: Dot's HG browser test found a standard Ball Drop sample median of 493 coins (23/56 at least 600), a Voltorb Flip clear/bust of 2,400/0, a scripted quiz 8/10 of 1,130, and weak Berry Picker and small Picross payouts. Keep pack prices, jackpots, and Adventure unchanged. The present source is cumulative IA with IB version markers only; these results are not Android playtests.

## Reproduce

`node source/scripts/audit-arcade-economy.cjs --runs-per-type 14 --seed 20261214 --out arcade-pilot.json`

This developer-only tool runs the existing real Ball Drop physics and reward resolver with seeded RNG, forced standard machine event, equal sample counts across four chassis, varied aim, no charge/nudge, and random offered perks. Card/booster grants use successful isolated stubs. Record raw coins (no profile multipliers), cards and boosters separately. Other pilot rows are source-derived formulas or catalogue counts, not simulated human play. The runner reads actual reward expressions with fail-closed source contracts. Do not run against an untrusted source checkout.

## Findings

* Ball Drop: 56 runs; median 660, mean 776.43, range 105–2570; 36/56 at least 600, zero physics assists. Mean 0.482 cards and 0.125 boosters per run. Median total main-ball flight 17.67 seconds (not elapsed game duration; excludes aiming, UI, settling of bonus balls, perk decisions and navigation). Median per chassis: Poké 767.5, Heavy 405, Sport 780, Lure 767.5. Heavy median flight 9.76 seconds versus Sport 24.15. Not representative expected return across actual events, player choices or unlocked chassis; no payout changes proposed from this alone.
* Berry Picker: timed 60-second easy/normal/hard modes, caps 70/100/140; unlimited survival cap 150 with no fixed duration. Raw minimum 20; at cap, a 600-coin target needs 9/6/5 completed timed rounds respectively (whole rounds; before navigation). Daily berries and rare delivery separate.
* Tile Puzzle: assumed 120s and 100 moves, easy/normal/hard yield 25/36/76 base coins. These are scenario estimates, not observed solve times; rare card/pack/gift and daily items separate.
* Normal quiz: for consecutive correct answers at half remaining timer followed by misses, 0/5/8/10 correct pay 100/625/1088/1432. Real order, speed, difficulty and endless mode affect earnings. This is not expected return or elapsed time.
* Voltorb: all five level clear banks are high enough to hit the 2,400 coin cap; a bust pays 0. Clear probability and solve duration unmeasured. Do not infer a four-pack expected return. Consider a deliberate risk/cash-out design in a later pass after measuring play.
* Picross: 312 puzzles (3 × 5x5 at 60; 154 × 10x10 at 150; 86 × 15x15 at 300; 69 × 20x15 at 450), 80,130 raw coins in finite first-clear potential. No replay coins. No solve-time evidence; first-clear milestones may work better than a repeatable fixed payout.

## Next steps and scope

The JSON inventory maps 43 venue activities to source owners: six pilot activities, 36 pending, Museum a collection activity. Some activities have multiple modes, including Cup variants and Pikachu Beach; inventory coverage does not imply all modes audited. Next measure fixed-duration skill games across low/medium/high performance, then puzzles/longer challenges, risk games (net profit after wagers, not gross), and mixed-reward activities. Collect actual complete run elapsed time where possible and report coins per active minute and per wall-clock minute separately. Keep first-clear/daily/rare prizes distinct from repeatable base income, and report zero returns, variability and time to selected booster. A 600-coin booster is a comparison benchmark, not a new universal shop price. No economy/scoring/AI/save change in IB.

48 focused tests (including 7 pilot-specific cases), 30 release parity contracts and copy-generator parity passed. Full CI and device acceptance pending.
