# SNAP99 Stage 15 — movement, evolution and Cave Poison

Baseline: v0.69.876 + Stages 1–14. 76 battle-enabled cards / 103 reserved slots. Stable IDs, rarity and artwork keys retained. The master design archive from Stage 14 remains unchanged.

## Enabled (10)
River: Vileplume, Shellder. Cave: Jigglypuff, Zubat, Weepinbell, Victreebel, Grimer, Muk, Koffing. Trainer: Koffing's Torment.

Carry Away only swaps full Pokémon stacks or transfers actual Energy/Tool cards within the same owner's field. No devolution, independent evolution movement or cross-owner transfers. Reuse shared Tool placement rules, switching helper and attachment validation. Water Dip uses the same selector, restricted to one Water-providing Energy. Petal Dance distributes the source's Grass-providing Energy to its allied Bench. Existing Jump Out attachment selection is reused for Corrosive Grab with Lost Zone destination. Shared evolution candidate rules are reused for Grimer's early evolution and Weepinbell's ordinary timing. Jigglypuff Rescue uses the shared once-per-turn key and existing deck-to-Bench search. Koffing's Torment requires a separate hand card and legal switches on both sides; each side selects its own replacement.

## Explicitly pending / unfinished designs
Flying Pikachu, Fallen Logs, Reflecting Pool, Mystery Pokémon eligibility and unfinished designs, Fighting Magmar resolution, Articuno's Egg modified Paralysis recovery. Ekans excluded unless appropriate authentic art is available. No new effects invented. Reflecting Pool is not playable; Spit Up's alternate Water matchup is pending with that Stadium. All other existing pending notes in Stage 14 remain applicable.

## Design-complete, implementation pending
River: Metapod, Slowpoke, Cloyster, Porygon. Cave: Jynx, Ditto, Articuno. Valley: Sandshrew, Sandslash, Mankey, Geodude, Staryu, Magikarp, Gyarados, Dragonite. Delta: Stump Pikachu, Pikachu on a Ball, Speed Pikachu. Cubone Tree and cosmic variant, Dash Engine, Professor Oak's Evaluation. Existing pending catalogue slots remain gated. Global first-turn attack restriction still pending. No guaranteed-heads or five-head cap for Evaluation.

## Validation and limitations
456/456 selected tests passed: 417 cumulative Snap tests (41 Stage 15), 39 existing regression tests. Earlier test assertions expecting Zubat and Torment to remain disabled were updated to reflect their implementation; retained the no-devolution and other design checks. Both sides tested via live action paths, not full autonomous CPU strategy. Existing generic evolution lock is used for Deafening Screech; not all historical alternate evolution handlers audited. Movement uses existing option-choice UI and attached Energy/Tool categories; historical non-Energy/non-Tool attached Trainer categories need separate audit. No mobile UI, APK/CI, release bump or shop registration. Artwork remains pending.
