# Classic secondary attack effects — first audit (v0.69.1171)

Baseline v1170 fast packaged-source verification passed (540 files); GitHub runs #1478, #1479 and #1480 succeeded. User's Lycanroc/Klinklang reports motivated a wider audit of the distinction between paying a real attack cost and resolving an additional effect if possible.

`node scripts/audit-secondary-attack-effects.cjs` scans locally registered battle-enabled Classic Pokémon attacks with a positive numeric damage field and an effect. The synthetic board has no Bench, hand, deck or discard, a neutral defender, and printed Basic Energy cost units (diagnostic only, not a full legality or damage oracle). It calls the shared effect-choice generator and reports exact card/attack/effect records with no choices. Before: 20,022 records, 60 missing choices, zero exceptions. After: same 20,022 records, 39 missing choices, zero exceptions. See the accompanying JSON for review candidates; many are legitimate restrictions. Generated-only assets, alternate/copied attacks, dynamic suppression, and all possible board/effect combinations are not exhaustively tested.

## Implemented

- Explicitly audited 14 positive Active-damage prints whose separate Bench hit used the primary `selectedDamage` effect. Normalize to existing `benchDamage` at Classic registration, including a nested sequence for Mudsdale's recoil. Preserve the exact printed base, extra damage, cost and text. Do not infer this from all positive damage fields: Decidueye Tracking Shot remains a true selected-target attack. Historical source records with ambiguous semantics (Team Magma's Mightyena Overrun, whose existing fixture requires Bench-only damage) remain unchanged until their printed source can be checked.
- Optional `chooseTarget` attacks with no legal target fall back to the primary attack, without starting an empty choice. Do not relax `required`, `useCost`, Trainer or Ability target gates. Dusclops Dark Mind and Magnemite Spark preserve base damage. Fearow's existing bespoke Shot Air choice gains a no-Bench fallback without changing its selected UID route.
- Lurantis-GX Flower Supply's three prints can hit without discarded Energy; one available Energy still attaches. Whimsicott Light Steps hits without a friendly Bench, and its existing real Energy movement still occurs when a Bench exists.
- Generic untyped discard recovery now includes Basic Energy records with `energyType` instead of `subtype`, extending v1170's legacy type handling to choices. Real physical recovery consumes the corresponding card.
- No broad attack cost relaxation, new CPU policy or deck-builder changes. All additional Bench damage uses the existing ordinary Bench-damage path; v1171 does not audit every prevention/reduction/redirect interaction.

## Validation

89 new bilateral tests passed, checking both damage targets, no Bench, exact Bench choice, Mudsdale recoil, Flower Supply partial recovery, Light Steps with/without Bench, legacy physical recovery, and negative controls for Dream Eater, Petal Blade Dance, Tracking Shot and optional-vs-required targeting. The scanner's remaining 39 records include 21 direct attack requirements, 7 sequences with attack requirements, 4 mandatory hand discards and 7 bespoke/selected-target cases. They are not 39 confirmed bugs.

Additional historical suite: 331/332 passed. The one failure, `v07176-ex-firered-leafgreen-audit.test.cjs` Super Scoop Up returns entire Evolution stack, reproduced with v1170's unchanged data/effects in a separate source copy. It remains open and was not changed or excluded from that diagnostic run. Full release gate outcome recorded below after completion. Android device acceptance remains pending.

Final release gate: 951 focused + 195 historical = 1,146/1,146 passed, version, Gradle source and all 30 shared release contracts passed. Extra historical diagnostic 331/332 passed with the pre-existing Super Scoop Up failure documented above.
