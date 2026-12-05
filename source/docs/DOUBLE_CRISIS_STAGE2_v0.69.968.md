# Double Crisis Stage 2 — v0.69.968

Adds nine playable prints (22/34): Camerupt, Kyogre-EX, Muk, Groudon-EX, Aqua Mightyena, Zangoose, Aqua Admin, Aqua Secret Base, Magma Admin. Card data checked against PokemonTCG/pokemon-tcg-data cards/en/dc1.json and individual Bulbapedia card records.

Power Saver counts five matching faction Pokémon across both boards, including the attacker; suppression disables the restriction. Muk's retreat modifier applies to both boards and stacks with Aqua Secret Base. Burning Draft reads discard only, choosing Fire/Fighting; the ability action carries the chosen Energy and UI labels distinguish choices. Faction filters recognize earlier prints. Both EX award two prizes. Deck metadata includes faction tags and preferred partners, but automated faction deck construction has not been exhaustively validated.

Validation: 407 focused regression tests, including 23 new tests, and 62/62 strict attack/Trainer smoke scenarios. No audit errors, warnings, review flags or skips for the registered cards. Full historical tests, autonomous CPU and APK compilation not run.

Remaining: 5 Walrein, 11 Claydol, 14 Aggron, 23 Aqua Diffuser, 24 Magma Pointer, 26 Aqua Grunt, 27 Aqua Great Ball, 30 Magma Grunt, 31 Magma Great Ball, 32 Magma Secret Base, 33 Double Aqua Energy, 34 Double Magma Energy. These are not yet registered in the battle module. Set remains mixed-only and incomplete.
