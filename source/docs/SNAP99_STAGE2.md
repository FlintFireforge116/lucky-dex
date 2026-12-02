# SNAP99 development stage 2
Requires Stage 1 applied to v0.69.876. No release version bump or shop/art changes.

Four more battle-enabled Pokémon: Pidgey, Doduo, Diglett, Dugtrio. Six of 101 slots are now battle-ready. The other 95 remain gated. No changes to art IDs, collector numbers or rarities.

- Pidgey: Whirlwind counts other Pidgey with a Whirlwind attack on either side, including Base Set Pidgey; excludes the attacker and Pidgey with different attacks; inflicts Confusion.
- Doduo: Squawk returns one random opposing hand card to deck bottom without shuffling; Trample deals 20 to opposing Active and Bench, normal Bench protection applies. Runtime base damage 20 while printed damage remains blank.
- Diglett: Burrow uses existing Basic-attacker damage prevention; Corkscrew Dig uses existing selected damage, Active or Bench.
- Dugtrio: Magnitude counts only allied Benched Diglett (+20) and Dugtrio (+50).

Shared effect extensions: optional bottomOnly for shuffleRandomHandCard (default unchanged), optional excludeSelf for fieldCountDamage (default unchanged). All other logic reused. No Evaluation runtime changes yet.

Verification: 25 Stage 2 tests + 10 Stage 1 + 32 existing regression tests passed (67 total). Additional Unseen Forces suite yielded one failure in the existing Energy Search test; verified the same failure with Stage 1 restored and no Stage 2 engine modifications. 81/82 passed in combined run. Full CI/APK build not performed. Player/opponent action paths tested, not autonomous CPU decision quality.
