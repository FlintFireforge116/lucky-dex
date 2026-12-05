# LuckyDex v0.69.975 — Wizards Black Star Promos stage 1

- Integrated 20/53 numbered prints: 3, 7, 12, 14, 17, 19, 20, 22, 23, 24, 25, 26, 27, 28, 31, 36, 37, 40, 45, 52. Remaining 33 prints are not registered in the battle engine.
- Printed card data checked against https://raw.githubusercontent.com/PokemonTCG/pokemon-tcg-data/master/cards/en/basep.json and set list https://bulbapedia.bulbagarden.net/wiki/Wizards_Black_Star_Promos_(TCG).
- Reused existing effects where possible; original Flying Pikachu retains -30 Fighting resistance. Birthday Surprise uses the existing declared-birthday flag, and the older Baby Pokémon use the established Baby rule. Ho-oh's printed 60/20 conditional attack uses a base 20 plus 40 on heads.
- Player/CPU deck builders explicitly require another set; mixed pools retain eligible promo identities. Collector mapping supports numbered and padded library IDs. Stamped/foil variants share the numbered print identity. Artwork URL availability not independently verified.
- No core battle engine changes. 520/520 focused regression tests passed, including 17 new gameplay/registry tests and included them in the release/Gradle checks. Strict set audit: 62/62 scenarios, no errors, warnings or skips; one review flag. Full historical suite, remote artwork loading, earlier set audit reruns and APK compilation are not verified by this pass.
