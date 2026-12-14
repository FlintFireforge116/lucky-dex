# 1214hn — opening consistency probe

The ordinary Classic Competitive comparison adds a bounded 0–8 point opening score for its featured neutral-matchup attack route. Random, Pocket, themed comparisons, single builds and CPU deck construction are unchanged. 48 deterministic samples per candidate, four own turns; no live state or persistent randomness. Sorted deck order and independent deck/Energy RNG streams keep repeated evaluations reproducible. The simulation is a deliberately limited setup policy, not the production battle engine or a win-rate estimate.

Ordinary setup: draw seven; if necessary swap the first hand card with the first eligible ordinary Basic in the deck (the current engine's guarantee); set aside five inaccessible Prizes; choose the route Basic as Active if present, otherwise another Basic. Draw one per own turn, respect eight-card hand cap, ordinary evolution timing and Bench capacity, and sample the ordered Basic Energy supply without replacement from 240 units. Attach manually to the route, distinguish completed line, paid attack cost and Active position. Only plain unconditional direct draw/search, single bench search (random when the descriptor is random), and own Switch are executed. One Supporter per turn. Unsupported effects, Rare Candy, Special Energy, ability acceleration, opponent interference, paid retreat, other attacker routes and nonstandard setup exceptions are not simulated. The prior acceleration/strategy scores remain. Nonstandard opening-active exceptions skip this probe entirely. The score is intentionally small to avoid displacing previous synergy evidence.

Matched audit: same restricted 12-set pool and seeds as 1214hm, 48 candidate evaluations across old/new selection (24 per side); all passed owned and battle legality and no missing Energy types. Scores below use the new evaluator for both selections.

| Type / seed | Before | After |
|---|---:|---:|
| Water 13 | 284 | 284 |
| Water 47 | 283 | 283 |
| Lightning 13 | 271 | 271 |
| Fire 47 | 275 | 275 |
| Darkness 13 | 257 | 258 |
| Darkness 47 | 261 | 261 |

Darkness 13 switched from Hydreigon / Dark Cutter (18/48 paid by turn 4, 15/48 paid and Active) to Umbreon VMAX / Max Darkness (35/48 paid, 30/48 paid and Active). This is model evidence, not a measured battle improvement. Five selections unchanged.

Unit fixture: Feraligatr Hydro Splash in a 30-card deck with inert filler, guaranteed line Basic. 128 trials, 1–1–1 line: 8 completed by turn 3; 2–2–2: 35; 3–3–3: 56. With 2–2–2 plus four Evolution Incense: 94. All four-Energy routes had zero paid by turn 3 under manual-only assumptions. These are deliberately synthetic fixtures, not legal recommended decks. Local repeated probe microbenchmark about 1.3 ms per 48 samples on this container; not a phone benchmark.
