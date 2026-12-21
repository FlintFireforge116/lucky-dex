# Stadium economy audit — 1214ic

Developer-only follow-up to IB. All 20 Kids Club games in the current venue registry have source-derived scenarios; 19 cover Easy/Normal/Hard, Clefairy covers rounds 1–15. No reward or price changes. Reproduce with `node source/scripts/audit-stadium-economy.cjs source/docs/ARCADE_STADIUM_1214ic.json`.

## Findings (raw base coins)

- Normal first place: Dig, Magikarp, Rock Harden and Thundering Dynamo 100; Snore War 110; Rattata and Pichu 120; Egg and Eevee 125; Sushi and Rampage 130; Streaming and Delibird 135. Normal fourth place across these placement games: 25–30.
- Ekans Master 250, Clear Cut perfect 165, Topsy and Barrier first with five knockouts/goals 180. Gutsy first with 40 hearts pays 190, or 265 with one golden heart. Furret first with score 20 pays 225. These are scenarios, not estimated averages or necessarily attainable maxima.
- Fixed active timers: Ekans normal 60s, Sushi 60s, Gutsy 42s, Furret 60s, Delibird 60s, Egg 59.22s. Magikarp's 20s is an input cutoff; landing cleanup extends it. Topsy/Barrier can finish early; their 60s ceiling is not a measured duration. Other races/survival/round-based modes require timing measurements. Never use a safety cap as average duration.
- Clefairy cash-out after 5/10/15 rounds is 75/376/1583 coins; a mistake on the next round returns 15/75/317. Snore War endless is capped at 180 coins. Gold Rock and Clear Cut mystery prizes are excluded from base coin comparisons; non-coin rewards remain separate.

## Dig! Dig! Dig! scripted sensitivity pilot

12 matched seeds per interval, Normal, perfect alternating inputs, 20ms simulation steps using actual core CPU and reward functions. At 100ms: 12/12 wins, mean 100 coins, mean full-race duration 18.17s. At 180ms: 9/12 wins, mean 92.5 coins, mean full-race duration 18.17s. At 260ms: 0/12 wins, mean 25 coins, mean 20.8s. Full race waits for all racers, not just player finish. No human input errors, countdown, menus, device timings or player modifiers. This is sensitivity evidence only; not a population earnings estimate.

## Next

26/42 earning activities now have quantitative pilot or scenario results (six IB + twenty IC); 16 remain. Museum excluded. Measure net wager economics, Dream World and remaining activities; then collect actual play durations and success distributions before broad balancing. Preserve jackpots and rare rewards. No Android/CI acceptance claimed.
