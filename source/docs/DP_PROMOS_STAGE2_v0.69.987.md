# LuckyDex 0.69.987 — Diamond & Pearl Black Star Promos stage 2

44/56 numbered prints enabled (up from 38). DP26 Dialga and DP27 Palkia reuse their Diamond & Pearl gameplay definitions. DP32 Magnezone, DP40 Regigigas, DP50 Arceus and DP52 Darkrai have separate gameplay definitions and collection IDs. DP32 Magnet Slash follows the official carddex: discard all attached Lightning Energy only, not Metal or other Energy. Mirror Shot applies the existing next-turn attack coin gate. Drag Off preserves the optional defender switch before damage; Giga Hammer locks only itself for the next own turn. Judgment discards all attached Energy and damages each opposing Benched Pokémon. Darkness Aura checks friendly Cresselia and applies +20 against the opposing Active before Weakness and Resistance; Hypnoblast uses the shared sleep coin flip.

Sources: https://bulbapedia.bulbagarden.net/wiki/DP_Black_Star_Promos_(TCG), https://assets.pokemon.com/assets/cms/pdf/tcg/carddex/black_star_modified.pdf, https://cardscloud.io/card/dpp-DP40, https://cardscloud.io/card/dpp-DP50, https://cardscloud.io/card/dpp-DP52.

Remaining gated: DP24, DP33, DP35, DP36, DP38, DP39, DP41, DP42, DP43, DP44, DP49, DP51. The two LV.X originals in Platinum remain disabled pending dedicated implementation. Mixed-set only; no changes to Expert selection policy. No Android compilation, exhaustive historical test run, remote artwork fetch or autonomous CPU battle run.

Validation: `sh scripts/prepare-dp-promos-stage2.sh`.
