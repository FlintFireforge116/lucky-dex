# v0.69.1183 — all-Energy discard audit

## Scope
BW7-89 and BW7-144 Land's Judgment: printed 80+ damage, optional discard of all Fighting Energy for +70. Consolidate three differing checks (legal modes, damage and actual payment) into classicLandsJudgmentPool. Use neoBasicUnits and attachedSpecialProvidesType, map eligible Basic units to original counters for existing simultaneous Cubone Tree recovery escrow, clear consumed conversion markers, carry original discard continuation. No printed card changes. Preserve initial eligible Special pool across payment; inactive Luminous does not join the payment after Rainbow is removed.

Four Cold Crush-GX printings (sm7-31, sm7-154, sm7-171, sma-SV54) pass bilateral full physical discard, Mist Energy protection, empty opponent and Cubone Tree continuation tests without code changes. Existing GX expenditure preserved.

## Evidence
68 new bilateral tests: 52/68 on unchanged 1182; 68/68 on 1183. All 16 failures were Landorus conversion, Luminous and recovery interactions. Additional BW7, Unbroken Bonds and Snap99 historical checks 116/116. No change to strategic policy. Full generated catalogue, APK and device remain pending.

Final local release gate: 2,390/2,390 passed (2,195 focused + 195 historical); clean exit. Catalogue diagnostic: 20,022 attack records, 38 review flags, 0 exceptions. CI #1489 confirmed v1180 APK successful; #1490/1491 building at latest check.
