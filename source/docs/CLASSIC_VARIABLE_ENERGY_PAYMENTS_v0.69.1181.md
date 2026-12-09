# v0.69.1181 — variable Energy payments

## Reuse and source review

EX Dragon Rayquaza ex (ex3-97) Dragon Burst uses Fire or Lightning Energy, not a Basic-only restriction. Dragons Exalted BW6-85/BW6-123, BW47 and ME55C-85 explicitly require Basic Energy. Retain their distinct 40x/60x multipliers. Printed references: https://cardpendium.com/card/ex3-97 and https://bulbapedia.bulbagarden.net/wiki/Rayquaza-EX_(Dragons_Exalted_85). Reuse `neoBasicUnits`, `attachedSpecialProvidesType`, `legacyDiscardBasic`, `legacyDiscardSpecial` from the earlier physical movement and mixed-payment passes. Shared pool used by the menu, resolver and pending discard; matching Special UIDs are snapshotted at selection so conditional providers do not newly join the same simultaneous discard. Initial physical-card count convention for original Special providers is retained for this release; exact multi-unit damage semantics are still a review item. Zero eligible resources cannot produce damage, even if ordinary symbols were legitimately paid via a reduction or Special providers. Unrelated cards and converted Basic original type are preserved. No new effect type or planner-policy change. Copied variable attacks and additional bespoke conditional provider interactions are not exhaustively validated.

Neo Destiny Shining Charizard neo4-107 White-hot Flame (https://turnzerohq.com/pokemon/cards/neo4-107) requires a Fire and a Lightning card or the attack does nothing. Replace the legacy raw Basic check with the existing `classicMixedDiscard` useCost plan, followed by the existing coin flip/selfDamage sequence. Normal RRRLL symbol requirement remains mandatory. Preserve 100 damage and 30 recoil on tails. Distinct physical cards are required even with a flexible provider or symbol-cost reduction.

## Validation

Initial 70-case bilateral suite: 30/70 on unchanged v1180; 70/70 with fixes. Expanded 84/84 includes invalid selection, full ordinary Shining Charizard payment, conversion and physical identity. Related historical EX Dragon, Dragons Exalted, Neo Destiny completion, Lugia and mixed-pair suites 274/274 (before the final invalid-type guard). Diagnostic 20,022 attack records, 38 flags, zero exceptions. CI #1487 (1178) successful, #1488/#1489 (1179/1180) in progress. Full network-generated catalogue and Android acceptance pending.

Final local release gate: 2,282/2,282 tests passed (2,087 focused + 195 historical), clean exit.
