# Mega Evolution Stage 4 — v0.69.899

15 new prints (10 distinct cards, 5 alternate artworks); 152/188 registered and battle-enabled. Canonical metadata FNV1a: e0a659d8 (pinned upstream blob 2ff50eeaab20cbf0f41492a5de6d4106efd8feed).

Reuses coin-gated targeted shuffle, conditional Stadium discard/lock, top-deck count damage, evolution-triggered top-deck Energy attachment, repeated random hand shuffle, typed discard/draw, shared ability-use limit, Bench partner requirements, team damage reduction, conditional hand reset and Stadium action. Shiftry requests a target only after heads instead of silently defaulting to the opponent's Active. Lunar Cycle requires Solrock and Basic Fighting Energy and is shared across copies. Solrock requires Benched Lunatone and ignores Weakness/Resistance. Existing modern Mega ex rules remain unchanged.

23 focused tests; 279 combined Black Bolt/White Flare/Mega Evolution tests; 12 Expert opening/battle tests; 438/438 strict smoke scenarios, no skips; 152/152 effect-compatible prints (239 effects), no static errors, warnings or review flags. Full APK and historical catalogue regeneration not run locally. Existing CI gates remain enabled; Stage 4 tests added to prepare-me1.sh and Gradle. Prior Neo Genesis Super Scoop Up failure remains recorded in Stage 3 notes and was not retested in this pass.
