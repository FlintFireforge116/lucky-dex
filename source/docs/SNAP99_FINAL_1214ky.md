# LuckyDex v0.69.1214ky — SNAP99 collection album

- Add a dedicated offline album to the TCG binder and retain access via Settings. All 120 stable IDs, printed names/numbers, and bundled art are used; ownership reflects existing save rows only.
- Separate 114 main and six Cosmic prints, count unique and total copies, filter by area, text and ownership, and view full art. No ownership is fabricated from battle access, names or collector numbers.
- Reconcile exact-key owned metadata on save load and binder rebuild, preserving counts and history. No new acquisition, trade, shop, rewards or pack routes are enabled. The existing external catalogue remains unchanged.
- New tests cover stable IDs, malformed rows, metadata repair, distinct variants, browser DOM interaction, no mutation by album, and gated acquisition. CI runs collection checks alongside final artwork.

## Host evidence
- Focused and existing binder/artwork/catalogue tests: 36/36 passed; 11 new collection tests. Browser interaction tested with a mock DOM, not a physical Android device. Patch version check passed.
- Previous 1214kx broad suite completed successfully: 1,696/1,696. No new full broad suite run for this collection-only patch; Android and CI remain unverified.
