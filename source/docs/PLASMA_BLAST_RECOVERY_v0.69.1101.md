# Plasma Blast recovery — 0.69.1101

- BW10-41 Sigilyph: use shared passive toolCapacity=4, with the existing owner-selected overflow choice on Ability suppression.
- BW10-95 Scoop Up Cyclone: return full evolution stack, physical Special Energy and Trainer attachments; Basic Energy uses its original ledger type and canonical generated refs. Retires any temporary conversions for returned units. Attached cards with an explicit different owner return to that owner. The normal eight-card Classic hand cap redirects excess to the bottom of its owner's deck. Unmapped synthetic Energy types use the existing Energy discard ledger.
- Both cards are FULL and deck-eligible; Cyclone retains ACE SPEC restriction. Remaining BW10 gates: Eelektross (33), Reversal Trigger (86).
- The three Neo Revelation cards remain gated; no Expert deck calibration changes.
- New focused tests cover both sides, four-Tool suppression, active promotion, complete return, prevention, overflow and conversion identity. Android compilation remains CI-only.
