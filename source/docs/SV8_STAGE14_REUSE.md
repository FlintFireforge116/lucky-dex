# Stage 14 reuse ledger — v0.69.766
- Wo-Chien: shared multiTargetDamage with the existing sm12DeckAtMost predicate; shared discardTop.
- Paldean Tauros: swsh1ReturnAttachments, Stage 2 Active predicate, optional return, existing protection against attack effects.
- Koraidon: swsh8LastAttackSpecies with ancientOther variant; track the actual attacker's UID, Ancient designation and own-turn counter, not just the species or global turn.
- Drayton (three prints): sm9TopPick, distinctKinds parameter; at most one Pokémon and one Trainer from the original top seven.
- Energy Search Pro: sv65ColorfulCatch with eight distinct types, ACE SPEC copy restriction. Shared Colorful Catch now also offers explicit physical or Classic Zone Basic Energy sources, using the existing coin-gated Zone search; each selected type counts once, including a failed Zone attempt. No Special Energy.
- Candidate discovery: scripts/find-mechanic-reuse.cjs against the pinned SV8 compact source. Reused mechanics reviewed for semantics rather than matching name alone.
- 220/252 prints enabled; 32 remain unregistered. 296/296 targeted regression tests, 616/616 strict smoke (0 skips), 344 effect descriptors accepted, 12/12 manifest unit tests. Full recursive historical preparation and Android APK build not run locally; CI gates retained. Manifest checks package consistency only.
