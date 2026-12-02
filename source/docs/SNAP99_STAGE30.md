# SNAP99 Stage 30 — Cubone Tree timing, immunity and historical payments

95/103 battle-enabled; all 63 main Pokémon enabled. Both Cubone Tree prints and Evaluation remain gated. Master notebook and pending-design register unchanged.

- Distinguish Pokémon Checkup from the ending player's turn even while activeSide is retained for KO, Prize and promotion handling. Clear the marker when advancing the turn. Poison and Burn KOs between turns cannot recover Grass Energy through Cubone Tree.
- Consult the known owner for New Moon Stadium protection when a departing slot is already detached. Keep normal Ability suppression and Wicked Wind behaviour.
- Reuse the existing attached-Energy discard helpers for Light Vaporeon's Wash Away, Super Energy Removal 2, Kingdra's Dual Burn, Flareon's Burn Booster, Magneton's Electric Blast, Raikou's Lightning Sphere, Slaking's Critical Move and Aquapolis Entei/Suicune attachment-triggered discards. Recovery preserves actual Special Energy references and existing payment counts; no attack or evolution rule changes.
- Both orientations have 26 new regression cases: Poison/Burn KO, detached Egg immunity and suppression, attachment-triggered discard, Wash Away, Electric Blast, Super Energy Removal 2, Dual Burn, Burn Booster, Critical Move and Lightning Sphere. New Moon tests exercise the existing Lunatone/Solrock interaction, including suppressed sources.
- Scope: distinct simultaneous discards in these older handlers still use existing handler order. Pre-damage and multi-target recovery selection, remaining historical paths and removal of the protection source itself still require audit. No Evaluation changes. No production activation, full historical suite, APK/CI, mobile UI or autonomous CPU validation.
