# LuckyDex 0.69.1106 — Crystal Guardians recovery

- Celebi Star (ex14-100) is battle/deck eligible; Delcatty ex, Swampert ex and Alakazam Star remain gated.
- Time Travel is an optional pre-KO choice for the owner, requiring a fresh opposing attack-damage KO. Heads discards attachments and returns only Celebi to the bottom of the deck without a KO or Prize. Tails/decline follows ordinary KO handling. No status restriction in the printed Power; general Power suppression applies.
- Leaf Shade counts provided Energy units and places damage counters on a chosen opposing Pokémon (no Weakness or Resistance). Gold Star deck limit is retained.
- 350 tests passed in prepare-crystal-guardians-recovery.sh (including 17 new tests, both sides, bench/active, decline, status, attack damage vs counters, discard and deck destination). No Android APK compilation performed locally.
- Known scope: Time Travel depends on fresh attack-damage provenance. Older handlers which do not record it may not offer Time Travel. Unusual interactions with other KO replacement/attachment recovery effects are not exhaustively tested.
- Source: https://bulbapedia.bulbagarden.net/wiki/Celebi_%E2%98%86_(EX_Crystal_Guardians_100)
