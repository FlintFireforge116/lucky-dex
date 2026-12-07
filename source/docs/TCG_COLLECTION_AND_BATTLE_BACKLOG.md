> **ARCHIVED / SUPERSEDED AS AN ACTIVE PLAN — 7 December 2026**
> Active schedule: docs/LUCKYDEX_ACTIVE_ROADMAP.md. The following text is historical reference, not current priorities, counts or CPU policy. Retain relevant rules, evidence and unresolved obligations; the new plan takes precedence for scheduling and CPU tactical difficulty.

# Collection and battle backlog — 0.69.716

Baseline: uploaded 0.69.715 source and repository `card-art-index.json` (200 set records, 21,478 artwork records). An artwork record is not proof a pack is offered or that it has battle rules. The Classic deck picker and the card-art catalogue are separate registries. Never mark an expansion complete merely because its artwork exists.

## Work queues

- **TODO — EXPERT SVP CPU POOL REVIEW (0.69.1045):** The final 23 pinned SVP prints remain playable and deck-eligible, but are temporarily held out of unrestricted all-set automatic Expert CPU construction to retain the last green 0.69.1044 pool. Restore their inclusion only after the full generated-catalogue Expert pressure audit passes. Restricted CPU pools and player decks retain all 165 prints. Do not lower the acceptance thresholds or remove the CI regression.

- **TODO — TO DELETE FROM NORMAL BOOSTER POOLS (after all TCG promo integration):** Audit tournament/League-stamped, staff and prerelease promotional variants currently obtainable in ordinary expansion packs. Example: Ultra Prism Lusamine SM5-153a (League-stamped), observed in a regular pack. Remove inappropriate variants from ordinary booster pools only, not the artwork catalogue, battle registry or existing player collections. Verify exact print IDs and preserve legitimate booster variants; move excluded promos to appropriate reward/acquisition routes later. No gameplay or pack changes during current integration.

- Finish Twilight Masquerade: 182/226 battle-enabled prints after stage 13; 44 still unregistered. Finish and independently audit before standalone deck generation.
- Main/special expansions after SV6: Shrouded Fable, Stellar Crown, Surging Sparks, Prismatic Evolutions, Journey Together, Destined Rivals, Black Bolt, White Flare, followed by Mega Evolution and subsequent released sets. The art snapshot includes these through Delta Reign (not necessarily complete for current releases). Check release status and source coverage for later products before enabling them.
- Earlier official releases absent from the Classic picker: Base Set 2, Southern Islands, Best of Game, Rumble, Dragon Vault, Double Crisis, Generations, Kalos Starter Set, Shining Legends, Pokémon GO, POP 1–9, and promo collections. Some are mainly reprints; verify exact printed gameplay equivalence before aliasing. Gallery and shiny subsets sometimes use the parent set's artwork key; count individual print IDs rather than assuming a separate missing expansion.
- Artwork/source gaps: no set records named Trick or Trade or Holiday Calendar in this index; no Topps Chrome records. The listed 2014, 2015, 2017, 2018, 2019 French, Dragon Discovery and 2026 McDonald's products have no separate matching named index entries. Do not infer that every card is missing: some may be under a different key or parent release. Verify each print and add collection routes where missing. Topps are non-game cards: collectible only, not fabricated battle stats.
- Historic and modern Black Star promos, energy sets and trainer kits: art index has numerous entries; battle and collection availability require separate audits. SWSH Black Star Promos: 304/304 battle-enabled after v0.69.1042. All five V-UNION families (six artwork quartets) enabled in manually assembled decks. Mixed-only catalogue retained. Mixed-art Morpeko assembly remains deferred. Auto-generated deck selection and unusual cross-era zone-transfer interactions require follow-up; retain Lusamine booster-pool TODO.
- Collection delivery: verify shop visibility, opening route, exact artwork, checklist denominator, owned print identity and migration before marking any set collectable. For verified mechanically identical reprints, retain unique collection identity and route to the correct gameplay implementation with normal same-name deck limits; never use artwork/name alone as proof of identical rules.

## Registry snapshot

The following counts measure loaded Classic print records only (some custom sets and historical alternate prints are included). They do not establish that the collection/shop route is available. For incomplete sets, compare against the printed denominator and review source variants.

| Set ID | Set | Registered | Deck eligible | Registry declared prints |
|---|---|---:|---:|---:|
| base1 | Base Set | 102 | 96 | 102 |
| base2 | Jungle | 64 | 64 | 64 |
| base3 | Fossil | 62 | 59 | 62 |
| base5 | Team Rocket | 83 | 40 | 83 |
| gym1 | Gym Heroes | 132 | 126 | 132 |
| gym2 | Gym Challenge | 132 | 126 | 132 |
| neo1 | Neo Genesis | 111 | 105 | 111 |
| neo2 | Neo Discovery | 75 | 75 | 75 |
| neo3 | Neo Revelation | 66 | 33 | 66 |
| neo4 | Neo Destiny | 113 | 113 | 105 |
| base6 | Legendary Collection | 110 | 110 | 110 |
| ecard1 | Expedition Base Set | 165 | 159 | 165 |
| ecard2 | Aquapolis | 182 | 182 | 182 |
| ecard3 | Skyridge | 182 | 182 | 182 |
| ex1 | EX Ruby & Sapphire | 109 | 103 | 109 |
| ex2 | EX Sandstorm | 100 | 100 | 100 |
| ex3 | EX Dragon | 100 | 100 | 100 |
| ex4 | EX Team Magma vs Team Aqua | 97 | 97 | 97 |
| ex5 | EX Hidden Legends | 102 | 102 | 102 |
| ex6 | EX FireRed & LeafGreen | 116 | 116 | 116 |
| ex7 | EX Team Rocket Returns | 111 | 111 | 111 |
| ex8 | EX Deoxys | 108 | 108 | 108 |
| ex9 | EX Emerald | 107 | 101 | 107 |
| ex10 | EX Unseen Forces | 145 | 145 | 145 |
| ex11 | EX Delta Species | 114 | 114 | 114 |
| ex12 | EX Legend Maker | 93 | 93 | 93 |
| ex13 | EX Holon Phantoms | 111 | 105 | 111 |
| ex14 | EX Crystal Guardians | 100 | 96 | 100 |
| ex15 | EX Dragon Frontiers | 101 | 101 | 101 |
| ex16 | EX Power Keepers | 108 | 102 | 108 |
| dp1 | Diamond & Pearl | 130 | 122 | 130 |
| dp2 | Mysterious Treasures | 124 | 124 | 123 |
| dp3 | Secret Wonders | 132 | 132 | 132 |
| dp4 | Great Encounters | 106 | 106 | 106 |
| dp5 | Majestic Dawn | 100 | 100 | 100 |
| dp6 | Legends Awakened | 146 | 146 | 146 |
| dp7 | Stormfront | 106 | 106 | 106 |
| pl1 | Platinum | 133 | 84 | 133 |
| pl2 | Rising Rivals | 120 | 120 | 120 |
| pl3 | Supreme Victors | 153 | 153 | 153 |
| pl4 | Arceus | 111 | 111 | 111 |
| hgss1 | HeartGold & SoulSilver | 124 | 116 | 124 |
| hgss2 | Unleashed | 96 | 96 | 96 |
| hgss3 | Undaunted | 91 | 91 | 91 |
| hgss4 | Triumphant | 103 | 103 | 103 |
| col1 | Call of Legends | 106 | 98 | 106 |
| bw1 | Black & White | 115 | 107 | 115 |
| bw2 | Emerging Powers | 98 | 98 | 98 |
| bw3 | Noble Victories | 102 | 102 | 102 |
| bw4 | Next Destinies | 103 | 101 | 103 |
| bw5 | Dark Explorers | 111 | 111 | 111 |
| bw6 | Dragons Exalted | 128 | 128 | 128 |
| bw7 | Boundaries Crossed | 153 | 153 | 153 |
| bw8 | Plasma Storm | 138 | 137 | 138 |
| bw9 | Plasma Freeze | 122 | 119 | 122 |
| bw10 | Plasma Blast | 105 | 76 | 105 |
| bw11 | Legendary Treasures | 0 | 0 | 140 |
| xy1 | XY | 0 | 0 | 146 |
| xy2 | Flashfire | 0 | 0 | 110 |
| xy3 | Furious Fists | 0 | 0 | 114 |
| xy4 | Phantom Forces | 0 | 0 | 124 |
| xy5 | Primal Clash | 0 | 0 | 164 |
| xy6 | Roaring Skies | 0 | 0 | 112 |
| xy7 | Ancient Origins | 0 | 0 | 101 |
| xy8 | BREAKthrough | 0 | 0 | 165 |
| xy9 | BREAKpoint | 0 | 0 | 126 |
| xy10 | Fates Collide | 129 | 129 | 129 |
| xy11 | Steam Siege | 116 | 116 | 116 |
| xy12 | Evolutions | 113 | 113 | 113 |
| sm1 | Sun & Moon | 173 | 173 | 173 |
| sm2 | Guardians Rising | 180 | 180 | 180 |
| sm3 | Burning Shadows | 177 | 177 | 177 |
| sm4 | Crimson Invasion | 126 | 126 | 126 |
| sm5 | Ultra Prism | 178 | 178 | 178 |
| sm6 | Forbidden Light | 150 | 150 | 150 |
| sm7 | Celestial Storm | 187 | 187 | 187 |
| sm75 | Dragon Majesty | 80 | 80 | 80 |
| sm8 | Lost Thunder | 240 | 240 | 240 |
| sm9 | Team Up | 198 | 198 | 198 |
| det1 | Detective Pikachu | 18 | 18 | 18 |
| sm10 | Unbroken Bonds | 238 | 238 | 238 |
| sm11 | Unified Minds | 261 | 261 | 261 |
| sm115 | Hidden Fates | 69 | 69 | 69 |
| sma | Hidden Fates Shiny Vault | 94 | 94 | 94 |
| sm12 | Cosmic Eclipse | 272 | 272 | 272 |
| swsh1 | Sword & Shield | 216 | 216 | 216 |
| swsh2 | Rebel Clash | 209 | 209 | 209 |
| swsh3 | Darkness Ablaze | 201 | 201 | 201 |
| swsh35 | Champion’s Path | 80 | 80 | 80 |
| swsh4 | Vivid Voltage | 203 | 203 | 203 |
| swsh45 | Shining Fates | 73 | 73 | 73 |
| swsh45sv | Shining Fates Shiny Vault | 122 | 122 | 122 |
| swsh5 | Battle Styles | 183 | 183 | 183 |
| swsh6 | Chilling Reign | 233 | 233 | 233 |
| swsh7 | Evolving Skies | 237 | 237 | 237 |
| cel25 | Celebrations | 25 | 25 | 25 |
| cel25c | Celebrations: Classic Collection | 25 | 25 | 25 |
| swsh8 | Fusion Strike | 284 | 284 | 284 |
| swsh9 | Brilliant Stars | 186 | 186 | 186 |
| swsh9tg | Brilliant Stars Trainer Gallery | 30 | 30 | 30 |
| swsh10 | Astral Radiance | 216 | 216 | 216 |
| swsh11 | Lost Origin | 217 | 217 | 217 |
| swsh12 | Silver Tempest | 215 | 215 | 215 |
| swsh12pt5 | Crown Zenith | 160 | 160 | 160 |
| swsh12pt5gg | Crown Zenith Galarian Gallery | 70 | 70 | 70 |
| SNAPFLORIO | New Pokémon Snap — Florio Nature Park | 123 | 123 | 123 |
| SNAPFOUNJA | New Pokémon Snap — Founja Jungle | 86 | 86 | 86 |
| sv1 | Scarlet & Violet | 258 | 256 | 258 |
| sv2 | Paldea Evolved | 279 | 277 | 279 |
| sv3 | Obsidian Flames | 230 | 229 | 230 |
| sv3pt5 | 151 | 207 | 206 | 207 |
| sv4 | Paradox Rift | 266 | 266 | 266 |
| sv4pt5 | Paldean Fates | 245 | 245 | 245 |
| sv5 | Temporal Forces | 218 | 218 | 218 |
| sv6 | Twilight Masquerade | 182 | 182 | 226 |

## Artwork catalogue inventory

Raw names/keys from the uploaded artwork index, without asserting that these sets are all available through the shop.

| Artwork key | Name | Prints |
|---|---|---:|
| sv3-5 | 151 | 207 |
| me5-5 | 30th Celebration | 191 |
| XY7 | Ancient Origins | 101 |
| AQ | Aquapolis | 182 |
| PL4 | Arceus | 111 |
| me2-5 | Ascended Heroes | 295 |
| SWSH10 | Astral Radiance | 246 |
| BS | Base Set | 102 |
| B2 | Base Set 2 | 130 |
| SWSH5 | Battle Styles | 183 |
| Best-of-Game | Best of Game | 9 |
| BW1 | Black & White | 115 |
| Black-White-Energy-2011-Unnumbered | Black & White Energy (2011 Unnumbered) | 8 |
| BWP | Black & White Promos | 99 |
| TK5B | Black & White Trainer Kit—Excadrill | 30 |
| TK5A | Black & White Trainer Kit—Zoroark | 30 |
| zsv10-5 | Black Bolt | 172 |
| BW7 | Boundaries Crossed | 153 |
| Box-Topper | Box Topper | 12 |
| XY9 | BREAKpoint | 126 |
| XY8 | BREAKthrough | 165 |
| SWSH9 | Brilliant Stars | 216 |
| SM3 | Burning Shadows | 192 |
| CL | Call of Legends | 106 |
| Ann25th | Celebrations | 25 |
| Ann25thR | Celebrations | 25 |
| SM7 | Celestial Storm | 200 |
| CPA | Champion's Path | 80 |
| me4 | Chaos Rising | 122 |
| SWSH6 | Chilling Reign | 233 |
| SM12 | Cosmic Eclipse | 272 |
| SM4 | Crimson Invasion | 132 |
| CZ | Crown Zenith | 230 |
| EX14 | Crystal Guardians | 100 |
| BW5 | Dark Explorers | 111 |
| SWSH3 | Darkness Ablaze | 201 |
| me6 | Delta Reign | 141 |
| EX11 | Delta Species | 114 |
| EX8 | Deoxys | 108 |
| sv10 | Destined Rivals | 244 |
| DET | Detective Pikachu | 18 |
| DP1 | Diamond & Pearl | 130 |
| Diamond-Pearl-Promos | Diamond & Pearl Promos | 56 |
| TK3L | Diamond & Pearl Trainer Kit—Lucario | 3 |
| TK3M | Diamond & Pearl Trainer Kit—Manaphy | 2 |
| DCR | Double Crisis | 34 |
| EX3 | Dragon | 100 |
| EX15 | Dragon Frontiers | 101 |
| DRM | Dragon Majesty | 88 |
| DRV | Dragon Vault | 21 |
| BW6 | Dragons Exalted | 128 |
| EX9 | Emerald | 107 |
| BW2 | Emerging Powers | 98 |
| XY12 | Evolutions | 113 |
| SWSH7 | Evolving Skies | 237 |
| TK1A | EX Trainer Kit—Latias | 7 |
| TK1O | EX Trainer Kit—Latios | 7 |
| TK2M | EX Trainer Kit—Minun | 6 |
| TK2P | EX Trainer Kit—Plusle | 3 |
| EX | Expedition | 165 |
| XY10 | Fates Collide | 129 |
| EX6 | FireRed & LeafGreen | 116 |
| XY2 | Flashfire | 110 |
| SM6 | Forbidden Light | 165 |
| FO | Fossil | 62 |
| XY3 | Furious Fists | 114 |
| SWSH8 | Fusion Strike | 284 |
| GEN | Generations | 117 |
| DP4 | Great Encounters | 106 |
| SM2 | Guardians Rising | 194 |
| G2 | Gym Challenge | 132 |
| G1 | Gym Heroes | 132 |
| HGSS1 | HeartGold & SoulSilver | 124 |
| HeartGold-SoulSilver-Promos | HeartGold & SoulSilver Promos | 25 |
| HIF | Hidden Fates | 69 |
| EX5 | Hidden Legends | 102 |
| EX13 | Holon Phantoms | 111 |
| HS-Energy-2010-Unnumbered | HS Energy (2010 Unnumbered) | 8 |
| TK4G | HS Trainer Kit—Gyarados | 2 |
| TK4R | HS Trainer Kit—Raichu | 2 |
| sv9 | Journey Together | 190 |
| JU | Jungle | 64 |
| XY0 | Kalos Starter Set | 39 |
| EX12 | Legend Maker | 93 |
| LC | Legendary Collection | 110 |
| BW11 | Legendary Treasures | 140 |
| DP6 | Legends Awakened | 146 |
| SWSH11 | Lost Origin | 247 |
| SM8 | Lost Thunder | 241 |
| DP5 | Majestic Dawn | 100 |
| MCD11 | McDonald's Collection 2011 | 12 |
| MCD12 | McDonald's Collection 2012 | 12 |
| MCD13 | McDonald's Collection 2013 | 12 |
| MCD16 | McDonald's Collection 2016 | 12 |
| MCD19 | McDonald's Collection 2019 | 12 |
| MCD21 | McDonald's Collection 2021 | 25 |
| MCD22 | McDonald's Collection 2022 | 15 |
| m23 | McDonald's Match Battle 2023 | 15 |
| me1 | Mega Evolution | 188 |
| mee | Mega Evolution Energy | 16 |
| mebsp | Mega Evolution Promos | 83 |
| Miscellaneous | Miscellaneous | 3 |
| MFB | My First Battle | 48 |
| DP2 | Mysterious Treasures | 124 |
| N4 | Neo Destiny | 113 |
| N2 | Neo Discovery | 75 |
| N1 | Neo Genesis | 111 |
| N3 | Neo Revelation | 66 |
| BW4 | Next Destinies | 103 |
| Nintendo-Black-Star-Promos | Nintendo Black Star Promos | 40 |
| BW3 | Noble Victories | 102 |
| sv3 | Obsidian Flames | 230 |
| sv2 | Paldea Evolved | 279 |
| sv4-5 | Paldean Fates | 245 |
| sv4 | Paradox Rift | 266 |
| me3 | Perfect Order | 124 |
| me2 | Phantasmal Flames | 130 |
| XY4 | Phantom Forces | 124 |
| me5 | Pitch Black | 120 |
| BW10 | Plasma Blast | 105 |
| BW9 | Plasma Freeze | 122 |
| BW8 | Plasma Storm | 138 |
| PL1 | Platinum | 133 |
| FUT20 | Pokémon Futsal Promos 2020 | 5 |
| PGO | Pokémon GO | 88 |
| CLB | Pokémon Trading Card Game Classic—Blastoise | 34 |
| CLC | Pokémon Trading Card Game Classic—Charizard | 34 |
| CLV | Pokémon Trading Card Game Classic—Venusaur | 34 |
| POP1 | POP Series 1 | 17 |
| POP2 | POP Series 2 | 17 |
| POP3 | POP Series 3 | 17 |
| POP4 | POP Series 4 | 17 |
| POP5 | POP Series 5 | 17 |
| POP6 | POP Series 6 | 17 |
| POP7 | POP Series 7 | 17 |
| POP8 | POP Series 8 | 17 |
| POP9 | POP Series 9 | 17 |
| EX16 | Power Keepers | 108 |
| XY5 | Primal Clash | 164 |
| sv8-5 | Prismatic Evolutions | 180 |
| SWSH2 | Rebel Clash | 209 |
| PL2 | Rising Rivals | 120 |
| XY6 | Roaring Skies | 112 |
| EX1 | Ruby & Sapphire | 109 |
| RM | Rumble | 16 |
| EX2 | Sandstorm | 100 |
| SV1 | Scarlet & Violet | 258 |
| sve | Scarlet & Violet Energy | 24 |
| svbsp | Scarlet & Violet Promos | 224 |
| DP3 | Secret Wonders | 132 |
| SWSH45SV | Shining Fates | 195 |
| SM35 | Shining Legends | 83 |
| sv6-5 | Shrouded Fable | 99 |
| SWSH12 | Silver Tempest | 245 |
| SK | Skyridge | 182 |
| SI | Southern Islands | 18 |
| XY11 | Steam Siege | 116 |
| sv7 | Stellar Crown | 175 |
| DP7 | Stormfront | 106 |
| SM1 | Sun & Moon | 170 |
| Sun-Moon-Energy | Sun & Moon Energy | 9 |
| Sun-Moon-Energy-Team-Up | Sun & Moon Energy (Team Up) | 9 |
| SMP | Sun & Moon Promos | 251 |
| TK10B | Sun & Moon Trainer Kit—Alolan Raichu | 17 |
| TK10A | Sun & Moon Trainer Kit—Lycanroc | 17 |
| PL3 | Supreme Victors | 153 |
| sv8 | Surging Sparks | 252 |
| SWSH1 | Sword & Shield | 216 |
| Sword-Shield-Energy | Sword & Shield Energy | 9 |
| Sword-Shield-Energy-Brilliant-Stars | Sword & Shield Energy (Brilliant Stars) | 8 |
| Promo_SWSH | Sword & Shield Promos | 307 |
| EX4 | Team Magma vs Team Aqua | 97 |
| RO | Team Rocket | 83 |
| EX7 | Team Rocket Returns | 111 |
| SM9 | Team Up | 199 |
| sv5 | Temporal Forces | 218 |
| HGSS4 | Triumphant | 103 |
| sv6 | Twilight Masquerade | 226 |
| SM5 | Ultra Prism | 191 |
| SM10 | Unbroken Bonds | 238 |
| HGSS3 | Undaunted | 91 |
| SM11 | Unified Minds | 261 |
| HGSS2 | Unleashed | 96 |
| EX10 | Unseen Forces | 145 |
| Victory-Medals | Victory Medals | 9 |
| SWSH4 | Vivid Voltage | 203 |
| rsv10-5 | White Flare | 173 |
| Wizards-Black-Star-Promos | Wizards Black Star Promos | 53 |
| World-Collection | World Collection | 9 |
| XY1 | XY | 146 |
| XY-Energy-2013-Unnumbered | XY Energy (2013 Unnumbered) | 9 |
| XYP | XY Promos | 216 |
| TK7A | XY Trainer Kit—Bisharp | 30 |
| TK8B | XY Trainer Kit—Latias | 30 |
| TK8A | XY Trainer Kit—Latios | 30 |
| TK6A | XY Trainer Kit—Noivern | 30 |
| TK9A | XY Trainer Kit—Pikachu Libre | 30 |
| TK9B | XY Trainer Kit—Suicune | 30 |
| TK6B | XY Trainer Kit—Sylveon | 30 |
| TK7B | XY Trainer Kit—Wigglytuff | 30 |
