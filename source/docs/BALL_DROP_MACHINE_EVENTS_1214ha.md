# Ball Drop machine events — 1214ha

Each new run independently rolls one of five mutually exclusive rare events. Standard boards remain 90% of runs; each event is 2%. The event stays fixed until replay/new run.

- Shiny Frenzy: every manual ball has a gold outline and +100 landing coins, paid once; bonus balls do not inherit this benefit.
- Distortion World: two additional Warp pins form an independent linked pair; normal gravity is multiplied by 0.85 on all balls, including Rain and Double Team. Temporary move gravity takes precedence.
- Jackpot Fever: the seven starting slots receive one normal prize upgrade (the Mystery slot upgrades its eventual reveal). Refreshed slots are ordinary, and booster upgrades preserve the pack.
- Metronome Madness: all ten initial special pins are Metronome. Each transforms using the existing move resolution, and obsolete warp links are removed.
- Multiball Madness: one extra small reward-eligible ball per manual drop. It cannot be nudged, does not count toward the manual ball total, and does not inherit main-ball perks. All rewards settle before the next perk or turn. Existing Ball Rain and Double Team limits remain in place.

Event odds, gravity and coin bonus are initial tuning values. Android UI and full economy balance remain unverified. The old selector wiring assertion is updated to include the perk offer added in 1214gz; the older lifecycle tests explicitly select a normal machine to prevent random event interference.
