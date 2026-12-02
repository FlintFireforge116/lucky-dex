# SNAP99 Stage 14 — recovered designs

Baseline: v0.69.876 + Stages 1–13. This patch preserves every existing card ID and artwork key. The reconstructed master notebook is included verbatim in `docs/SNAP99_MASTER_DESIGN_NOTEBOOK.txt` as the design archive (its Stage 13 counts are historical). Latest explicit user corrections take precedence.

## Enabled in this patch (11)
Bulbasaur, Poliwag, Slowbro, Squirtle, Graveler, Goldeen, Starmie, Dratini, Surfing Pikachu, Balloon Pikachu, Ball Chansey. All stats and effects are from the recovered course/variant sheets. Existing battle handlers reused; Shell Smash snapshots previous attack history before its own resolution, Poliwag's coin count includes both fields, Rad Moves and Delightful Floating use the shared damage pipeline. Ball Chansey and Koffing's Torment were absent from the original roster; assigned stable new IDs and provisional numbers 102 and 103 without renumbering any existing card. Final print numbering must put cosmic cards after the standard set, so 102/103 are development placeholders, not final print numbers. Ball Chansey is an additional form, not one of the 63 main species. Koffing's Torment remains battle-gated.

## Explicitly pending (not approved for invented effects)
- Flying Pikachu: final design unfinished.
- Fallen Logs and Reflecting Pool: general Stadium effects unfinished. Bulbasaur's existing Hide Away checks for Fallen Logs by card name; no new Stadium effect invented.
- Mystery Pokémon: confirm photographic eligibility; individual unfinished designs (including spore-cloud Vileplume and mid-transformation Ditto) remain gated. Confirm final candidate roster and naming before changing IDs.
- Fighting Magmar: proposed symmetric clash is not final; decide full versus simplified attack resolution.
- Articuno's Egg: exact modified Paralysis recovery rules pending. Ordinary Articuno and Jynx have recovered designs, but related hatching effects still need integration.
- Ekans: excluded unless suitable authentic artwork becomes available.

## Design-complete, implementation pending
River: Metapod, Vileplume, Slowpoke, Shellder, Cloyster, Porygon. Cave: all ten main Pokémon. Valley: Sandshrew, Sandslash, Mankey, Geodude, Staryu, Magikarp, Gyarados, Dragonite. Delta: Stump Pikachu, Pikachu on a Ball, Speed Pikachu. Koffing's Torment, Cubone Tree (including cosmic), Dash Engine, Professor Oak's Evaluation. Further work required for first-turn attack restriction, shared discard tracking, broad hand-play/evolution locks, transformation and advanced choices. Zubat's Carry Away must never move an Evolution card separately or devolve a Pokémon; move whole stacks or legal attachments only. Never revive the superseded guaranteed-heads Evaluation proposal. Use existing mechanics before introducing new systems.

## Validation and limitations
397/397 selected tests passed (376 cumulative Snap tests, 21 existing regression tests). Tests exercise both sides, not full autonomous CPU strategy. No APK/CI build or release bump. Slowbro's attack-reduction timing and Ball Chansey's temporary reduction use the existing shared damage modifier system; older bespoke effect paths require further audit. Fallen Logs is unavailable until final design. Shop registration and art remain outstanding. Catalogue 66 battle-enabled / 103 reserved slots, provisional standard count 97 and cosmic count 6; potential additional unfinished cards not yet assigned slots.
