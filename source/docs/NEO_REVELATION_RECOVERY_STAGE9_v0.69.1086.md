# Neo Revelation recovery stage 9 (0.69.1086)

Restores Celebi #3. Source catalogue: 92 partial overall, 62/66 Neo Revelation enabled. No global partial-count equality assertions.

- Psychic Damage places one damage counter per heads on three flips, not attack damage. Weakness and Resistance do not apply; ordinary attack-effect protection does.
- Time Travel resolves before KO triggers and Prize claims during an opposing attack KO resolution, including counter placement. Heads shuffles the Pokémon and all attached cards into its deck using the shared physical return flow; tails allows the normal KO. Sleep, Confusion, Paralysis and Power suppression disable it. Checkup and own-turn attack KOs do not trigger it. Uses the engine's attack-resolution cause and active side to recognize attack KOs, including effects without damage-source tags.
- Card reference: https://bulbapedia.bulbagarden.net/wiki/Celebi_(Neo_Revelation_3)
- Broad Expert CPU deck pool unchanged pending calibration. Entei, Porygon2, Parasect and Unown [K] remain disabled. Actual APK build is left to GitHub Actions.
