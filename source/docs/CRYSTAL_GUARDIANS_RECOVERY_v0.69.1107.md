# LuckyDex 0.69.1107 — Crystal Guardians recovery: Alakazam Star

- Alakazam Star (ex14-99) is now battle/deck eligible; only Delcatty ex and Swampert ex remain gated in Crystal Guardians (98/100).
- Psychic Select retrieves one selected physical discard card or a Basic Energy ledger unit, respecting Allergic Pollen and the app's hand cap.
- Skill Copy requires a Pokémon discarded from the attacker's own hand, then offers its attacks using the existing copied-attack and staged-payment pipeline. Insufficient copied Energy costs result in no effect after the hand discard. Recursive copy attacks and unsupported attack implementations are blocked. Existing Gold Star deck limit is unchanged.
- Validation: 17 new tests (both battle sides), 367/367 tests in prepare-crystal-guardians-recovery.sh. Gradle structural and version checks passed. No Android APK build performed locally.
- Known scope: cross-generation attack-specific prerequisites and exceptional copy combinations are not exhaustively audited. Modern GX/VSTAR selection uses the existing once-per-game restrictions; recursive copy chains resolve without effect. Special discard destinations such as Prism Star are not separately audited in Skill Copy. Card source: existing printed text in tcg-classic-crystal-guardians.js.
