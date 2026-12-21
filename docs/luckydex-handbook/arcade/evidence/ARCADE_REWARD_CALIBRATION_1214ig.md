# 1214ig — Arcade reward calibration, first implementation

All 41 earning activities have a baseline audit (IB–IF; Surf retired in ID). This is a provisional targeted rebalance, not a claim of matched real-world coin earnings. Existing historical reports remain unchanged. No pack price, Ball Drop, quiz, Unown, Clefairy, rare jackpot, wager, daily item reward, Adventure, or battle changes. No new profile schema.

| Activity | Prior | New |
|---|---|---|
| Berry Picker | Score/24, floor 20, caps 70/100/140/150 | Score/10, no idle payout, caps 220/350/500/900 |
| Tile Puzzle (120 s, 100 moves scenario, E/N/H) | 25/36/76 | 130/270/522; retains move and time deductions |
| Picross 5×5 / 10×10 / 15×15 / 20×15 | 60/150/300/450 | 120/350/750/1200, plus 600 on last new clear of each area |
| Wailord Normal, 15 flawless matching hits | 310 | 489 |
| Master Cup champion (Dash, Power, Impact, Target, Elemental, Endurance) | 620 each | 1085/1240/1395/1395/1860/2480 |

Picross finite new-save total: 201,560 first-clear coins + 18,600 area completion coins = 220,160. Completion is recorded before the existing common award/save path; area bonus is calculated before updating that record. Partial old areas qualify on their final new clear. Already completed areas and replayed puzzles receive no retroactive/repeat payout. Actual completion path exercised with shared platform, mocked persistence and reload; no browser visual verification. Cup multipliers apply at settlement for both division and type Cups, not exhibition/individual rounds. Display rewards on division selection and Picross level selection. Zero-score Berry awards zero coins. All raw coin values exclude existing profile modifiers. Tile effective lower bounds 100/180/392 and maxima 280/420/672; the time and move reductions are each bounded at 140. Wailord score contribution increased 65%, fixed contribution unchanged and cap raised to 1120 before difficulty multiplier.

Remaining: Voltorb cash-out with persistence and gift semantics; targeted Stadium calibration after representative timings; Fishing wider collection integration without changing token economy. Human playtime, real UI layout, Android and remote CI not verified. No automatic future changes.
