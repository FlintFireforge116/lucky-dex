# LuckyDex 0.69.1027 — Champions Festival across BW, XY and SM

Seven prints now enabled: BW95, XY27, XY91, XY176, SM78, SM148, SM231. Each uses the approved four-Pokémon adaptation (three Benched and an Active): once during each player's turn, heal 10 from each of that player's Pokémon. Normal Stadium restrictions apply. BW 99/99, XY 208/216, SM 249/251. No battle core change required. Printed source: https://bulbapedia.bulbagarden.net/wiki/Champions_Festival_(BW_Promo_95).

Also repaired missing collection-to-gameplay projection for HGSS, BW and XY promos, respecting canonical IDs, library keys, BW004/BW005, suffixes and source checks.

The historical base EX dependencies for the eight remaining XY prints need verification with actual generated catalogues: the supplied XY3, XY4 and XY5 JS files are empty build-time stubs. They are generated in Gradle, not proof that those Pokémon are absent from the APK. Do not create duplicate base cards. Remaining SM187 and SM246 stay deferred. Existing manual audit flags remain; full historical tests, remote artwork, autonomous CPU gameplay and APK compilation not verified locally.
