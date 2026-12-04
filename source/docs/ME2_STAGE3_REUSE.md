# Phantasmal Flames stage 3 — v0.69.905

115/130 battle-enabled prints. Eight distinct entries and four alternate artworks added. Canonical metadata FNV1a e2d49344 for the 12 new rows (includes exact Ignition Energy rules). Earlier rows unchanged.

- Toxtricity uses the existing Basic Energy search/attach and ordered Zone coin-check pipeline. Its optional recipient damage parameter applies only on a successful attachment, and its activation requires an eligible Darkness Bench and available Energy. On Zone tails neither the supply nor recipient damage changes.
- Empoleon uses the existing passive attack-effect immunity and temporary damage reduction. Ambipom uses the shared two-card discard and two-distinct-target damage sequence. Smeargle reuses Sigilyph's Tri Recharge, explicitly Basic-only recovery. Linoone reuses Showtime with a modern Mega Evolution ex requirement.
- Grimsley's Move generalizes the existing Summoning Gate top-deck search with a one-card limit, Darkness filter, mandatory valid choice, later-turn and Bench-space legality and shuffle-to-bottom remainder. Older Summoning Gate defaults remain unchanged.
- Jumbo Ice Cream uses the existing heal effect with the live provided Energy count, not the number of physical cards. Ignition Energy #124 uses the same dynamic value and end-of-turn discard logic as White Flare #86. Both artwork IDs retain their own print identity. No new effect type.
- Standalone Phantasmal Flames deck generation remains locked until all 130 prints are registered. Remaining: 29, 36, 53, 56, 85, 86, 88, 92, 101, 111, 112, 116, 117, 121, 126.

Validation: 23 focused tests, 655 recent expansion tests, 747 older expansion tests, 12 Expert opening and battle tests, 312/312 strict smoke scenarios, all 115 enabled and 172 effects accepted. Full APK build and historical catalogue regeneration not performed locally. The release manifest verifies integrity, not CI success.
