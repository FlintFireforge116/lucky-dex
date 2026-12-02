# SNAP99 Stage 8 — Beach completion and Tunnel/Stadium integration

Baseline: Stage 7 (v0.69.876 plus stages 1–7). No release version bump or shop registration.

Seven newly battle-enabled cards, 29/101 total: Butterfree, Meowth, Lapras, Magnemite, Magneton, Professor Oak's Laboratory, Whirlpool. Beach is 11/11, Tunnel is 5/9, Volcano is 7/9, additional cards 6/38. All other courses remain gated. Catalogue numbering, rarity and art keys unchanged.

- Kaleidoscope counts other unsuppressed copies on both sides; Flutter Around uses the existing two-coin attack gate.
- Jump Out returns a chosen opposing attached card, and Victory Dance uses previous own-turn KO history, private Prize inspection, an optional atomic exchange, and the existing choice UI. Prizes remain face-down.
- Serene Beauty doubles Basic Water only with three live allied copies, without stacking. Submerge preserves Pokémon stacks, moves individual Basic/Special Energy and Tools, enforces Tool capacity, and allows stopping.
- Magnetic Evolution uses the existing evolution-lock checks but waives timing, chooses a valid Magneton before discarding two other complete Magnemite slots, prioritizes hand, permits discarding the Active and does not award Prizes.
- Metal Pull is shared once per turn, searches physical Metal first then the engine's ordered Basic Energy supply. Floating Spin reuses optional Energy redistribution.
- Laboratory and Whirlpool use existing Stadium actions and shared turn tracking. Laboratory interprets any non-Stadium Trainer whose name contains Professor Oak as qualifying. Whirlpool returns a Water Pokémon or Basic Water Energy from discard, including the Basic Energy ledger. Both use the existing Classic hand-cap/energy representation and suppression rules.
- Zubat's no-devolution rule is preserved; not yet enabled.

Validation: 192 cumulative Snap tests (54 Stage 8); 41 selected existing regressions; 233 total passed. Both battle sides and Victory Dance choice rendering exercised. Full autonomous CPU behavior, device UI, full APK/CI and exhaustive historical interactions not validated. Sign effects and birds remain gated, as do other not-yet-specified designs. Special Energy and Tool transfers reuse existing engine restrictions; unusual historical attachments may need further playtesting.
