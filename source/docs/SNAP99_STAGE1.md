# Original Pokémon Snap (SNAP99) — development stage 1

Base: uploaded v0.69.876, archive commit 4d8e336c55792f281c43b621a84a361541dd1dd8.

This is a source-development patch, not a versioned APK or a published booster product. The proposed set title, code, collector order and rarities remain adjustable. Stable IDs/art keys do not depend on collector order.

- 101 planned entries: 63 original species, 6 Delta Pikachu, 3 provisional Mystery Pokémon, 3 Eggs, 6 standard Signs, 4 environmental Stadiums, 2 Supporters, 8 equipment/other Trainers, 6 cosmic Sign reprints. 95 standard + 6 secret slots. Ekans excluded for now.
- 29 complete Pokémon designs transcribed from the supplied Beach, Tunnel and Volcano sheets; 7 Trainer designs captured from the latest discussion. Unconfirmed cards are intentionally not filled with invented gameplay. The other 34 main species, variants, Egg text and other incomplete Trainer/Sign effects require exact original design wording.
- Rarity assignments use the ordinary single-Prize Pokémon 151 print rarity when available, otherwise conventional rarity based on species/stage; Legendary Birds, Mew, Charizard, Gyarados, Dragonite and Kangaskhan are Rare, Delta/Mystery variants Rare, ordinary Trainers Uncommon, cosmic reprints Secret Rare, Evaluation ACE SPEC Rare. No official pull rates or booster contents changed.
- Rapidash and Arcanine are the only runtime-enabled cards in this stage. All other designs are isolated from the live catalogue. No shop, pack, set-picker, CPU deck preset or art download changes. The tested cards use existing shared mechanics, with no replacement of the general battle engine. The actual runtime catalogue has only two extra cards.
- Artwork has not been generated, registered as downloadable, or bundled. When the final card images are ready, map them to the stable IDs rather than changing gameplay IDs. The art manifest supplied with this patch lists the provisional number and stable filename for each planned card.
- Lapras Water Jet uses WWW, not WWWW. Snorlax uses actual Sleep, not a blanket attack restriction. Lava Pool is the canonical name. The source text for unresolved effects is intentionally not treated as final.

## Professor Oak's Evaluation: implementation contract (not yet implemented)

ACE SPEC Supporter, playable only with a Bench Pokémon on each side, consumes Supporter and ACE SPEC slot. On tie no removal. Otherwise shuffle loser, evolution stack and all attached cards into its owner's deck, no Prizes, mandatory promotion. Each attack demonstrated separately from the same current battlefield snapshot, actual attached Energy (including bonus requirements), current HP, modifiers, Weakness, Resistance, current Bench and turn history. Bypass only printed Energy affordability. Genuine random outcomes; no assumed heads and no five-head limit. Until-tails coin flips continue until tails. Existing shared engine includes some capped until-tails paths; review these specifically for Evaluation, rather than silently reusing caps or globally changing existing cards. Any pathological RNG or nonterminating reflip mechanic needs an explicit fail-safe policy, not a fabricated score.

Provisional constants: Size=remaining HP; Pose=20 per printed Energy symbol; Same Pokémon=30 per matching allied Benched Pokémon; Special=0/20/40/60/80/100/120 by existing rarity tiers. Technique=sum actual opposing attack damage (including Bench, uncapped by remaining HP), damage counters (10 each), attributable one Checkup tick of Poison/Burn (actual modified amount), Confusion 30, Paralysis 30, Sleep 20, successful direct KO 50. Ordinary damage-based KO gets no additional bonus. Unmet requirements yield no effect. Existing unrelated conditions must not be repeatedly credited. No positive points from friendly damage. Optional utility points remain unapproved. Scoring constants are tunable; actual attack simulation and state isolation are required, not a separate approximate damage formula.

Each attack must use isolated state and ordinary legal effects and randomness. No real state mutations except final removal. Commit before sampling actual results; no preview/rerolls. CPU may estimate win probability without knowing committed results. Hidden information must not be exposed. Define consistent legal choice handling before implementation. Dedicated Snap-style result screen with category/attack/coin breakdown and animation skipping. Reuse engine functionality wherever possible.

## Verification

Run from source/: `node --test tests/snap99-stage1.test.cjs`

10 focused tests passed in the uploaded source with the patch applied: catalogue, gating, Rapidash and Arcanine attacks on both sides. Two existing suites passed (21 tests): `tests/v07876-destined-rivals-stage5.test.cjs` and `tests/v069127-lental-printed-rarity.test.cjs`. No full APK/CI build or comprehensive regression run was performed. Do not tag or publish this as a finished expansion.
