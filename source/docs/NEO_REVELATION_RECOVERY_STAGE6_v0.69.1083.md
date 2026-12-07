# Neo Revelation recovery stage 6 (0.69.1083)

Restored non-holo Entei #17, Raikou #22 and Suicune #27. Global incomplete count 96; Neo Revelation 58/66 battle-enabled. Broad Expert pool remains excluded pending calibration.

- Legendary Body: active-only, including Sleep, Confusion and Paralysis; prevents non-Stadium Trainer effects from either player, using shared target checks and a legacy mutation guard. Discards attached Trainers to their owner's discard pile. Stadium effects, attacks and normal Energy attachment are not prevented.
- Mega Flame: two coins, choose an attached Energy card for each tails, including Special Energy and non-Fire basic Energy. Lightning Spark: flip only if the opponent has a Bench, then choose a target for 20. Crystal Wave: 40 on heads, 30 then defender-chosen switch on tails.
- Card sources: https://bulbapedia.bulbagarden.net/wiki/Entei_(Neo_Revelation_17), https://bulbapedia.bulbagarden.net/wiki/Raikou_(Neo_Revelation_22), https://bulbapedia.bulbagarden.net/wiki/Suicune_(Neo_Revelation_27).
- Focused tests exercise both battle sides and representative Trainer paths; not an exhaustive cross-product of all Trainer cards. APK build remains for CI.

Validation: `sh scripts/prepare-neo-revelation-recovery-stage6.sh`.
