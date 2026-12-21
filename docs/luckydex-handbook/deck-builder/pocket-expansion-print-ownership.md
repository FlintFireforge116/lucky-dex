# Pocket independent expansion filters: print ownership

Stage 2B — regression coverage, no runtime changes.

The current foundation scopes by canonical gameplay expansion, not collectible print expansion. Actual catalogue prints P-A-009 and P-A-015 both resolve to A1-094. Owned copies aggregate under that gameplay identity; the normal two-copy limit still applies. A1 scope admits these copies; P-A-only Pokémon scope does not admit that canonical card. Distinct same-name gameplay cards remain separate. Legacy opaque IDs can resolve via set and number, not name. Non-Pocket collection rows are ignored.

This is a deliberate provisional policy inherited from Stage 2A, not a new exact-print filter. Confirm the desired treatment of cross-set reprints before exposing controls; exact-print eligibility would require variant-level quantity filtering and consistent UI/validation semantics. No changes to Cup rules, ownership projection, or saved decks. Manual browsing, persistence, Cup integration, full regression and device tests remain pending.

Validation: 5 new tests and 6 foundation tests passed using the actual local catalogue; no failures or skips. This does not certify every alternate print or rarity interaction.
