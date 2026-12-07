# LuckyDex 0.69.1104 – Plasma Freeze complete

- Enabled Kecleon bw9-94 in the persistent BW9 mapping. Imittack uses the existing cost-checked Copy Anything pipeline restricted to the opposing Active Pokémon; copied choices, staged payments and post-damage effects use the copying Pokémon's side. Insufficient Energy and recursive copy attacks resolve with no copied effect.
- Color Change follows the opposing Active's effective types while Kecleon is Active and its Ability is not suppressed. Two opposing Kecleon cannot recurse indefinitely; the circular lookup falls back to the repeated Pokémon's printed type. The copied attack label now includes nested selections.
- 13 new focused tests (both battle sides), all 240 targeted preparation tests passed; BW9 122/122 and BW10 105/105 regenerated, version and Gradle structural checks passed. Cross-era bespoke copied attack interactions are not exhaustively verified; Android APK build remains pending. Expert deck calibration unchanged.
- Remaining incomplete source records: 10 (Fossil 2, Neo Revelation 3, Crystal Guardians 4, Plasma Storm 1).
