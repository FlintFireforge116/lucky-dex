# v0.69.1195 — copied attack targeting

- Foul Play and Nightcap could overwrite a copied attack’s intended Active/Bench target with the donor Pokémon’s location. Separate source coordinates from serialized nested effect choices in Classic direct board-copy actions and reuse the nested action for resolution and post-damage effects. Preserve existing copied symbol costs, use-cost waivers, source filters and once-per-game logic.
- Menu labels show donor position and selected target independently, including identical physical prints on distinct Bench slots.
- Original 26-case Aqua Dive suite: 12/26 on v1194, 26/26 corrected. Expanded 48/48 covers both sides, 12 independent duplicate-donor/recipient combinations and other shared board-copy cards. Related historical sweep 670/670. Catalogue diagnostic 20,022 records, 38 existing flags, zero exceptions.
- v1194 repository commit 544b94f341f66f5463018c61c008d080e8ac43bd: CI run #1503 completed successfully.
- No catalogue generation definitions changed. Recursive copy-of-copy, bespoke payments, Android and generated-catalogue CI remain open.

Full local release gate: 3,233/3,233 (3,038 focused + 195 historical); full preparation exited 0.
