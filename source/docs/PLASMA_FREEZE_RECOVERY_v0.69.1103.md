# LuckyDex 0.69.1103 – Plasma Freeze recovery

- Enabled Exeggcute bw9-4 and Cofagrigus bw9-56 in the persistent BW9 generator. Kecleon remains gated.
- Propagation shares the BW10 discard action, with per-physical-UID once-per-turn limit retained from the existing LuckyDex implementation. Both prints respect hand capacity, Ability suppression, Slime Mold and Allergic Pollen. No in-play activation.
- Six Feet Under selects a complete three-counter allocation before resolving self-KO and counter placement through shared rules. Normal KO and Prize resolution follows the allocation. Beginner CPU avoids blind self-sacrifice; broader Expert deck calibration unchanged.
- Full release preparation: 227/227 tests passed, including 13 new focused tests, regenerated BW9/BW10, version and Gradle source checks. Android APK compilation is pending CI.
- Remaining incomplete source records: 11 (BW9 1, BW8 1, Fossil 2, Neo Revelation 3, Crystal Guardians 4).
