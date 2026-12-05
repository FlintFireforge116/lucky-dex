# LuckyDex 0.69.973 — EX Trainer Kits complete

Four kits: tk1a (10), tk1b (10), tk2a (12), tk2b (12). 38 deck-eligible Pokémon/Trainers, six collectible basic Energy prints using the separate Classic Energy Zone. Four exclusive Pokémon use existing effects; 34 Pokémon/Trainer reprints and six basic Energy prints clone their original definitions. Source identity mapping in data/classic/ex-trainer-kit-reprint-map.json. Printed cards have no rarity symbols; labels use the original source rarity or Rare Holo for exclusive Pokémon. Mixed-set only; standalone kit decks are not offered.

Sources: https://bulbapedia.bulbagarden.net/wiki/Category:EX_Trainer_Kit_cards and https://bulbapedia.bulbagarden.net/wiki/Category:EX_Trainer_Kit_2_cards, individual exclusive cards and Serebii kit lists. Reprint mechanics inherited, not independently audited field-by-field. Metadata derives required Energy from printed attack costs. No core engine changes.

Validation: shared version/Gradle checks passed, 492 focused tests passed (16 new), 124 kit smoke scenarios and 232 gallery smoke scenarios passed without errors, warnings or skips. Six kit review flags remain. Combined preparation hit execution timeout after the first gallery audit; remaining two gallery audits passed when invoked separately. Full historical tests, autonomous CPU deck quality and Android build not run.
