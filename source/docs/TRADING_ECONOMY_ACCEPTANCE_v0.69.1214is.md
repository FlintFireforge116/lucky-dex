# Trading economy acceptance — v0.69.1214is

Baseline: IR, reconstructed from the supplied archive and successive local installers. IR remote commit was not located at the time of checking. No remote push is performed by this patch.

## Offline evidence

Run `node scripts/audit-trading-economy.cjs` from `source`. Physical metadata comes from the checked-in repository card-art-index plus the same bundled overlays used by the runtime catalogue. Pocket metadata comes from the generated print catalogue with URL metadata joined from checked-in import rows by print ID. No remote catalogue or image is fetched. The source metadata can differ from installed ZIPs or live catalogue responses; custom Snap sets that need native installation are excluded. Pocket symbolic metadata lacks separate shiny flags where the source import does not supply them; explicit named shiny rarities remain distinct. This is a price/eligibility audit of local metadata, not a guarantee of live pack availability or art correctness.

See the companion JSON: 21,619 physical prints, 4,534 Pocket prints; 18,844 physical and 4,314 Pocket eligible; 217 eligible C1 prints; zero eligible prints at or below ordinary Dust salvage value. Minimum price/salvage ratio 15. The audit checks price versus the existing ordinary tier salvage table; it is not a proof that all multi-system reward paths are exploit-free.

## Repairs

Pocket C-series source canonicalization and Dust eligibility; exact C-series fallback in the wishlist, trade and Dust deck-reserve paths. Explicit source still wins; no broad C-prefix matching. Known Pocket diamond/star/crown symbols map to existing English rarity classes and distinct Pocket trade classes. Physical rarity rules and named Pocket rarities are not changed. No price, reward amount or special-ticket purchase route changes. Symbolic metadata previously misclassified can now receive the intended rarity valuation; no natural event probability constants were changed.

## Regression evidence

Seven new tests cover catalogue pricing, glyph equivalence, C1 legacy identity, conversion/redemption cycles with reserved copies, stale/failed redemptions, reward-only special tickets, and C1 trade source inference. 89/89 focused tests; 268/268 APK audit group tests; 30 shared release parity contracts; copy-generator parity passed. Existing market and wishlist fixtures retained. Live catalogue, actual long-session affordability, full GitHub build and Android acceptance are pending. No live human earnings or market usefulness rates were measured by this pass.
