# SNAP99 Stage 18 — Valley completion and Articuno partnership

Baseline: v0.69.876 + Stages 1–17. 92 battle-enabled / 103 reserved slots; 62/63 main species registered for battle. No renumbering, art-key, shop, or release changes.

## Enabled (3)
- Dragonite: Whirlpool Dweller uses shared destination eligibility for ordinary retreat, shared switching, Snap movement, and opening/mandatory promotion preference with last-resort exceptions. Suppression permits entry; removing Whirlpool does not eject the current Active. Victorious Emerge requires actual Bench-to-Active entry on its owner's current turn, discards all Energy and awards one additional Prize only for an opposing Active damage KO. Soar Above reuses temporary attack protection.
- Articuno: Stage 1 Legend Call uses the same direct placement and setup exception as the other birds. Frozen Majesty has 90 damage normally; the specific Frozen Melody-evolved instance receives 150 and Paralysis. Marker survives switching, and is cleared on removal/devolution rather than inherited by a new instance.
- Jynx: Frost Breath deals 40 and Paralyzes. Frozen Melody checks actual current-turn Flute use and uses legal evolution candidate checks, with a chosen Benched Egg and hand/deck Articuno. Preserves stack, attachments and damage; bypasses ordinary evolution timing but not separate evolution locks. Full live synergy is unavailable until Articuno's Egg is enabled. Tests use a temporary injected fossil-like fixture (not a new production card or Freeze Burn implementation).

## Pending
Ditto is the last main species. Speed Pikachu and Dash Engine need global opening-attack rules. Cubone Tree and its cosmic reprint need reliable discard replacement. Professor Oak's Evaluation needs isolated attack simulation and UI. Flying Pikachu, Mystery candidates, Articuno's Egg Freeze Burn recovery, Fallen Logs, Reflecting Pool and Fighting Magmar remain pending as documented in Stage 14. No Zubat devolution or independent evolution movement.

## Validation and limitations
39 new Snap tests, covering both battle sides, setup/promotion, ordinary retreat and shared switching, suppression, Pester Ball, damage KO Prize bonus, shield prevention, Jynx hand/deck fixture evolution and Legend Call. Full historical direct-switch handlers, copy/repeat-attack variants, CPU deck-building preferences, mobile UI and APK/CI still require wider validation. No production Egg or speculative Freeze Burn implementation. The Stage 17 count assertion is now a minimum, retaining its per-card checks. Stage 17 source hashes verified against its actual patch payload.
