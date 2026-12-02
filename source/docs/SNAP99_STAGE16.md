# SNAP99 Stage 16 — Valley protection and evolution

Baseline: v0.69.876 + Stages 1–15. 83 battle-enabled cards / 103 reserved slots. Stable identifiers, rarity, artwork keys and master design archive retained.

## Enabled (7)
Sandshrew, Sandslash, Mankey, Geodude, Staryu, Magikarp, Gyarados. Valley now 12/13. Subterranean Hole protects the Bench through the shared attack guard and direct damage handler. Magnitude counts functioning sources on both fields and its collateral bypasses only Subterranean Hole; Earthquake has no collateral. Punch Away and Boulder Crush use a damage-only prevention bypass rather than ignoring all defensive effects. Staryu uses existing legal evolution candidate checks, hand selection and discard recovery. Magikarp heals before searching, evolves using the attack exception, and receives Basic Water from the deck or existing Classic supply per actual 10 damage healed. The Gyarados bonus checks the specific instance and prior turn.

## Pending
Dragonite's Active-entry restriction and Prize modifier; River: Metapod, Slowpoke, Cloyster, Porygon; Cave: Jynx, Ditto, Articuno; remaining Delta variants; Cubone Tree and cosmic print; Dash Engine and global opening-attack rules; Professor Oak's Evaluation. Unfinished design register from Stage 14/15 remains in force: Flying Pikachu, Fallen Logs, Reflecting Pool, Mystery eligibility and missing designs, Fighting Magmar, Articuno's Egg recovery wording. Zubat must never devolve or move an evolution card independently.

## Validation and limitations
446/446 cumulative Snap tests (29 new); 45/45 selected historical bench, evolution, damage-counter, switching and matchup regressions. Both sides exercised via legal actions. Stage 15's exact enabled-count assertion changed to a minimum so later cards can be enabled. Some bespoke historical prevention, damage and reduction handlers remain to be audited; the prevention bypass is not a proof of universal coverage. Collateral uses shared matchup, damage modifier and guard helpers; bespoke damage-trigger interactions require further verification. No autonomous CPU strategy, mobile layout, full APK/CI, version bump, artwork or shop release tested.
