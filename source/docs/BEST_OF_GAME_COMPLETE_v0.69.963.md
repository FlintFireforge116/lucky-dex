# LuckyDex 0.69.963 — Best of Game complete

All nine numbered prints enabled. Dark Ivysaur (bp-6) uses the English Best of Game Poké-Body Vine Pull: on voluntary retreat, its owner chooses an opposing Bench Pokémon to bring Active. Generic switching does not trigger the Body; Ability suppression is checked before the retreat. Fury Strikes gives the defender three mandatory repeatable marker choices, then resolves the chosen damage together without Weakness or Resistance. Markers exist only in the pending choice, and damage uses attack provenance. CPU defender allocation prefers protected or higher-remaining-HP Pokémon and avoids unnecessary knockouts. This is a tactical heuristic, not exhaustive minimax.

The set registry now includes BP_SET (the earlier cards existed but the set was missing from the returned registry). Mixed-set only; stamped/jumbo prints share identities. Card text verified against https://bulbapedia.bulbagarden.net/wiki/Dark_Ivysaur_(Best_of_Game_6) and https://limitlesstcg.com/cards/BG/6.

Preparation: 160 focused regression tests and 32/32 strict attack/Trainer smokes, zero skips, warnings or errors. Includes 19 new tests, both sides, including defender CPU choice and delayed KO. Full historical suite, all cross-era interactions, full autonomous CPU games and Android APK build not run.
