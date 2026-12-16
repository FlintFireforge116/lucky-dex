# LuckyDex v0.69.1214kx — SNAP99 final artwork

- Connect all 120 bundled WebP prints to the live Classic and shared battle databases, using final collector numbers rather than old gameplay IDs. Both normal and large artwork use the exact same 1000-pixel-wide bundled file. IDs, names, rules, and collector numbers remain unchanged.
- Prefer the authoritative bundled print over stale owned artwork in the shared battle renderer, which also supplies deck editing and battle choice cards. Other sets retain existing owned-art precedence.
- Six Cosmic Stadiums and three Hidden Passage prints retain their distinct images. Booster image metadata points to the existing bundled booster, without enabling shop or pack acquisition. Update the existing gallery label to clarify that battle artwork is available.
- Add a dedicated CI step for final artwork and print/catalogue tests. No image bytes changed or duplicated in this patch. Collection, shop, pack odds, and normal acquisition remain gated; Android rendering/CI not verified on device.

## Host evidence
- Focused tests: 24/24 passed (nine new artwork tests), covering all 120 exact image hashes, both database paths, player/CPU artwork URLs, deck editor HTML, browser UMD, stale owned rows, and booster checksum. Patch version check passed.
- Full broad regression not verified at packaging time; use CI before treating the full suite as green.
