# Dragon Vault stage 1 — v0.69.964

- 21 numbered prints registered, 18 battle/deck enabled. Set registered as mixed-only pending completion.
- English printed card reference: https://raw.githubusercontent.com/PokemonTCG/pokemon-tcg-data/master/cards/en/dv1.json
- Reuses existing effects for coin attacks, status, healing, deck discard, named search, conditional partner bonuses, Shred, recovery and bench damage. Rayquaza, Exp. Share and Super Rod reuse verified existing definitions. Exp. Share print ID added to both knockout offer and resolution paths.
- Gated: Salamence #8 (opponent chooses cards to discard down to four), Fraxure #14 (Grit passive), First Ticket #19 (pre-game first-player selection). No placeholder is enabled. Stamped variants are not separately represented.
- 20 targeted tests added; 201 focused regression tests pass, including older Next Destinies/Best of Game/Southern Islands/Shining Legends/deck quality tests. Strict smoke audit: 64/64, zero skips, errors or warnings, two review flags. Full historical suite, Android APK and autonomous CPU gameplay not run.
- Apply over v0.69.963. Run scripts/prepare-release.sh for fast SHA-256 and version check or scripts/prepare-release.sh --full for the recorded full focused preparation.
