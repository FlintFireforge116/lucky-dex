# Arcade economy audit — 1214if

Completes initial quantitative coverage of 41 earning activities (42 registered activities including the Museum). No live economy change. Benchmark: 600 Lucky Coins, not a universal booster price.

Reproduce from repository root: `node source/scripts/audit-remaining-arcade-economy.cjs source/docs/ARCADE_REMAINING_1214if.json`.

## Remaining games

- Berry Blender: three hypothetical results pay 137, 557 and 883 coins. No measured completion time.
- Unown Decoder: a seven-letter answer with half of the timer remaining, repeated for scoring purposes only, gives Normal cashouts of 106, 592 and 1341 coins after 1, 5 and 10 correct answers. A mistake returns 20% of the bank (21, 118, 268 coins). Actual question sequences differ.
- Fishing: normal-sized example catches give 2/15/34/76 Lucky Coins for Magikarp/Dratini/Lapras/Suicune respectively. Coin pouch adds 650 to its 20-coin catch reward. Tackle costs Fishing Tokens, not Lucky Coins. Dust, tickets and packs are separate. 120 deterministic fights with a 200ms scripted tracking policy: Old Rod Magikarp 40/40, Old Rod Lapras 0/40, Super Rod Lapras 17/40. These are conditional fights, not random encounter frequencies, and exclude casting/menus.
- Fossil Dig: 128 paired seeded boards; blind alternating-tool random strikes recover only 0.016 finds/site on average, unsuitable as a human model. An explicitly hidden-location-informed pickaxe policy recovers 3.422/4.516 buried finds on average before collapse. In this optimistic scenario new-Museum mean coins are 119.922 and complete-Museum mean coins are 253.672 for the same hauls. All-buried potential is 135.547/340.508 coins, not attainable on every site. Items, new exhibits, cards and boosters are reported separately. No cave-in or optimal-play claim.
- Roulette: 27 selected occupancy/stake/category scenarios; before golden events, uniform outcomes and rounded payouts approximately break even on expected net. Default golden bonus adds positive expected value, but actual sessions vary and can lose coins. No new payout proposed.
- Slot Machine: exact enumeration of 9,261 uniform stopped windows for each of three stake sizes. Mean gross less stake is negative for each base scenario. Does not include free replays, power, Reel Time, or timing skill; not an estimate of full live return. Treat wagers separately from ordinary earnings.

## Next steps

First cross-game calibration should identify low-reward repeatable non-wager games, compare plausible time/skill bands, and preserve rare rewards as separate outcomes. Prioritize Berry Picker, Picross first-clear/milestones, Wailord and Goldenrod Cup rewards; use further timed playtests before deciding on exact payouts. Voltorb Flip needs a separate risk/cash-out design pass. Keep pack prices and Adventure unchanged. Fishing and Fossil Dig need collection-aware metrics, not simply coin parity. Do not incentivise wager play as a required source of coins.

Coverage is an initial audit, not an assurance of balanced rewards or a measurement of average human earnings. See the IB/IC/ID/IE reports for prior cohorts. Local 37 focused tests and 165 APK-audit group tests passed; release and copy-generator parity passed. Full remote CI and device testing unverified.
