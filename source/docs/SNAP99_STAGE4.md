# SNAP99 development stage 4
Requires Stage 3 applied to v0.69.876. No release version bump, art, shop or APK changes.

Three more battle-enabled cards: Snorlax, Charmander, Pokémon Food. 13/101 planned cards now enabled (11 Pokémon and 2 Items). Other incomplete cards remain gated.

- Pokémon Food: identical existing Fluffruit heal effect, 20 damage from a chosen allied Pokémon, separate card identity. Reuses healing restrictions and the successful Trainer-play history marker.
- Snorlax: triggered beginTurn Ability applies genuine Sleep to the owner's Active Snorlax; while its Ability is functioning, skip the normal Sleep recovery coin at Checkup. Suppression restores normal recovery. Flute removes Sleep normally; +40 attack damage if played in the current turn. Energetic Dance flips a real coin and on heads uses existing chosen Item discard recovery. Its damage preview reflects the deterministic Flute bonus independently of the Item coin.
- Charmander: Call for Family uses the existing chosen deck-to-Bench search for Basic Charmander. Normal Group Torment uses allied Bench name scaling. With a current-turn Poké Flute and an unsuppressed attacking Snap Charmander, replace the normal attack with Confusion and one chosen opposing Energy discard per functioning allied Synchronised Dance Ability (attacker included). No damage. Select actual Basic or Special Energy from either opposing Active or Bench; repeated selections on one Pokémon are permitted. Uses the existing physical Energy discard handler and existing effect-choice continuation. If no eligible Energy remains, finish normally. Existing effect protection is respected; not every historical Energy-specific protection or AI choice heuristic has been individually audited.
- Zubat remains gated with the explicit no-devolution rule. No changes to Oak's Evaluation, rarity, stable IDs or artwork paths.

Kangaskhan and Electrode remain pending: need effect-driven switching protection (without blocking ordinary retreat) and after-Trainer resolution damage, respectively. Pester Ball's exact switch prerequisite remains unresolved. Do not mark these playable prematurely.

Verification: 89/89 Snap tests pass (29 new). 21/22 additional legacy regressions pass; Mixed Energy Ark test fails identically on the Stage 3 baseline (8 vs 9). No new failure identified in this test selection. Full autonomous CPU and APK/CI not tested.
