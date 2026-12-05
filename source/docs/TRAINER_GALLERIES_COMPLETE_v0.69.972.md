# LuckyDex 0.69.972 — Later Trainer Galleries

Adds the 30 numbered physical prints for each of Astral Radiance, Lost Origin and Silver Tempest Trainer Gallery (90 total). 89 borrow existing battle definitions via explicit reprint maps; Professor Burnet uses the existing selectable deck discard rule capped at two cards. The mappings preserve separate collection IDs, art and rarity, while sharing name-based deck copy limits. The galleries are marked mixed-only until standalone deck quality is verified. Both deck-builder and CPU filters expose the new sets.

Sources: Pokémon TCG Data English card lists (swsh10tg, swsh11tg, swsh12tg), the RareDex gallery checklists, and Bulbapedia card/reprint pages, including Professor Burnet (SWSH Promo 167). The full machine-readable gallery files could not be fetched directly in the build environment; mappings are manually compiled against those checklists, selected reprint references and the existing local source definitions. No claim of independent field-by-field source equivalence for all 90.

Core identity checks now recognize the mapped reprints for Netherworld Gate, Cursed Message, Deep Sea King, Selfish Lips and Eternal Zone. Effects checks recognize reprints for Guardian of Love, Lustrous Body, Stand Sentry, Fighting Instinct, Weather Reading, Toughness Boost, Unfazed Fat and Throwing Coach. Audit fixtures provide appropriate Water discard, Pokémon V, previous knockout and Trainer discard for Melony, Nessa, Raihan and Sordward & Shielbert.

The wider historical test run timed out. Focused tests and strict per-gallery smokes are the release gate; APK and full autonomous CPU gameplay remain unverified. Six audit review flags concern custom/passive rules, rather than skipped or failed smoke actions.
