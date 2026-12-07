# v0.69.1113 — Fossil and catalogue recovery complete

Incremental patch from 0.69.1112. Both Fossil Ditto prints (base3-3 and base3-18) are battle-enabled and deck eligible. Fossil 62/62, Neo Revelation 66/66, Crystal Guardians 100/100. Recovery ledger: 177/177 records enabled or reconciled; this is not a claim of exhaustive mechanical compatibility.

## Transform

Continuous effective-card view of the opposing Active, with no replacement of the actual physical Ditto ID, stack, counters or attachments. Copies printed HP, type, weakness/resistance, retreat, attacks and shared Power/Ability definitions. No opponent attachments, damage or conditions are copied. Transform is disabled on the Bench, by Sleep, Confusion, Paralysis or Power suppression; Toxic Gas and mirror Ditto avoid recursive copying. Recheck HP after switching and after opposing promotion. Typed attack affordability and common typed payment/damage effects accept flexible Energy without changing the underlying Energy ledger; Double Colorless still provides two units. CPU chooses copied attacks and attachment types, and the battle view exposes the copied attack options.

Historical special case: copying Mysterious Fossil sets HP to 10, prevents retreat, inherits status immunity and does not count as a knockout or award a Prize when Ditto is knocked out in that form. The original Ditto is discarded. See the historical Wizards of the Coast Fossil FAQ and chat rulings.

## Verification and limits

25 new dedicated tests include both sides, both prints, dynamic form switching, status and suppression, mirror recursion, copied Curse, typed payments, Double Colorless, copied Hydro Pump, retreat and promotion knockouts, CPU attack choice and the Mysterious Fossil no-Prize ruling. The recovery preparation script also runs the historical Fossil suite and existing main recovery regression suite.

Cross-era design: Ditto retains its physical identity and ordinary one-Prize value except the tested fossil no-Prize case. Not all bespoke card-ID-specific handlers, inherited evolution/upgrade traits, external attack grants, Rule Box or modern name/stage interactions are emulated by the live view. Some card-specific interactions may need follow-up migration. No exhaustive cross-card audit or Android APK/device test was performed. Three historical Florio failures were reproduced against v1111 in the preceding release and remain outside this patch.
