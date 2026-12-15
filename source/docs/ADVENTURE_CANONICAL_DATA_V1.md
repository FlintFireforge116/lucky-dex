# Adventure canonical data contract v1

This is a data-only foundation, not a live campaign replacement. Existing Adventure code, saves, encounters, currencies and progression are unchanged. Later stages will connect imported data to a new world graph and battle engine after migration planning.

## Provenance and scope

Reference games: FireRed (primary), LeafGreen (alternate version). Source: [pret/pokefirered](https://github.com/pret/pokefirered/blob/ce6406d8c2eaf46d543c8a2606de0c3cb1951982/src/data/wild_encounters.json), commit `ce6406d8c2eaf46d543c8a2606de0c3cb1951982`, Git blob SHA-1 `176027bbc114fcaa42464b0f49c90de26538f555`. The importer accepts only that exact blob. No original ROM, code, map tiles, dialogue or music is copied into the game. Review distribution rights before shipping externally. Factual encounter tables include the Sevii Islands; no story or version-specific event activation is inferred. Alternate Altering Cave records are not automatically accessible.

## Encounter layer

The envelope uses `schemaVersion: 1`, `region`, `referenceGame`, `source`, `coverage` and `records`. Future regional adapters can produce this shape, but the current importer/validator deliberately accepts only the two pinned Kanto games. Extend the validator alongside each future adapter. Each record contains a stable `id` (game plus original encounter label), `mapId` (source location ID, including floor), `sourceLabel`, and a map of named encounter `methods`. Multiple records may share a map ID; never collapse variants or assume an alternate table is active. The world graph will later map source IDs to LuckyDex location IDs and select variant records using verified progression flags.

Method keys: `land` (grass or other land terrain, including caves), `surf`, `rock-smash`, `old-rod`, `good-rod`, `super-rod`. Each method contains `sourceRate` (original engine value, NOT a direct percentage of steps or fishing casts) and an ordered `slots` array. Slots contain National Pokédex `speciesId`, inclusive `minLevel` and `maxLevel`, integer `weight` (conditional probability out of 100), and `sourceSlot` (original zero-based slot index). Preserve separate slots even when the same Pokémon appears more than once; otherwise level probabilities can change. Fishing rods use separate 100-weight distributions and share the source fishing rate. The `roll` helper samples a slot and then an inclusive level; it does not decide if an encounter happens. Repel, abilities, encounter frequency, Unown form selection and activation of alternate tables are not implemented here.

Unknown data is rejected, not fabricated. The full expected summary for each reference game is 132 records, 124 unique map IDs, 2176 source slots, 113 distinct species; 113 land tables, 50 surf, 14 rock smash and 50 of each fishing rod. The importer verifies a pinned blob, local species IDs, exact coverage, slot distributions and level ranges before writing an offline JSON snapshot. The `--verify` command checks structural integrity and coverage of generated data; it is not a cryptographic comparison of an edited output against the original source. The raw source is not needed after generation.

## Reproduce in Termux or a development checkout

From repository root, download the pinned JSON to a temporary file:

```sh
raw=$(mktemp) && \
curl -fL --retry 2 https://raw.githubusercontent.com/pret/pokefirered/ce6406d8c2eaf46d543c8a2606de0c3cb1951982/src/data/wild_encounters.json -o "$raw" && \
node source/scripts/import-adventure-encounters-v1.cjs --import "$raw" firered && \
node source/scripts/import-adventure-encounters-v1.cjs --import "$raw" leafgreen && \
rm "$raw" && \
(cd source && LUCKYDEX_ADVENTURE_REQUIRE_SNAPSHOTS=1 node --test tests/v08214jl-adventure-encounters.test.cjs)
```

Commit the resulting `app/src/main/assets/adventure/canonical/kanto-{firered,leafgreen}-v1.json` under `source`. Both files are unused by runtime for now. The test suite runs source-derived examples offline; strict mode requires both generated full snapshots. If either exists, tests require both. This makes the data import reproducible and avoids new runtime network requirements.

## Next layers (not implemented)

Locations and directed connections, with coordinates and traversal requirements kept separate from encounter data; trainer rosters keyed by stable source IDs; items and shops; progression gates and optional events. Preserve upstream provenance for each layer independently. Distinguish original reference rules from LuckyDex adaptations and keep missing data explicit. Existing save migration is a separate task.
