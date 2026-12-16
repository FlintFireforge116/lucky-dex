# SNAP99 final Pokémon metadata reconciliation — v0.69.1214ku

Baseline: 1214kt (120 live development IDs), reconstructed from the supplied 1214km source plus the checked sequential patches through kt. Remote CI and device status unavailable.

## Changes
The immutable final Pokémon profile is the source for rarity and defensive values. Remove provisional Fighting weakness on Ball Chansey, Poison Cloud Vileplume, Camouflaged Porygon and Transforming Ditto. Apply Fairy ×2 weakness on Dratini and Dragonite, following the explicit existing final-profile assumption for the unnumbered vintage weakness export. Normalize Unicode minus to the ASCII minus expected by the common damage resolver on Jynx, Articuno, Pikachu on a Ball and Supersonic Magnemite. Regular Snorlax is Rare (Evaluation rarity score 40), Sleeping Snorlax remains Uncommon (20). No new engine effect, no identity, art, number or pack change.

## Verification
The new tests compare 10 metadata fields for all 78 final Pokémon in the SNAP99, Classic and shared battle registries, run actual bilateral Fighting/Fairy/Grass damage, and check both Snorlax Evaluation scores. The earlier staging audit now requires no defensive or rarity differences instead of expecting stale weaknesses. Focused combined tests: 30/30. Source-only version guard passed.

## Remaining reconciliation
The staging audit still reports 11 names, 75 numbers and four printed attack-list differences. Keep legacy IDs stable until the dedicated migration; do not treat these as gameplay completion. Trainer review found provisional Snap Camera and Pokémon Album effects and one-copy restrictions, and obsolete ACE SPEC flags for Fighting Magmar and Professor Oak's Evaluation; resolve in separate passes. Artwork and pack activation remain gated. Full device/CI acceptance pending.

Full host SNAP99 regression: 1,634/1,634 passed (no skips).
