# v0.69.1173 — physical Energy movement and converted discard choices

Baseline: v0.69.1172 local source, 415-file SHA-256 manifest verified before edits. User has not yet confirmed v1172 Android acceptance. Patch contains v1172 changes as well so it can be applied directly over the supplied v1171 archive or a correctly applied v1172 patch.

## Physical card movement

Audit of locally registered root self-to-Bench `moveEnergy` attacks against their stored printed-text descriptions. Explicit print/name pairs (33 total) opt into a shared physical-card move, including Power Cyclone, Reflect Energy, Split Ball, Flame Ball, Bubble Launch, Swirling Slice, Shadow Cyclone, Make the Assist, Void Gale, Cold Cyclone, Aqua Reflect and Electric Current. Thirty allow any Energy, three are typed. All use a common actual Basic/Special Energy candidate list and carry the selected type/physical UID into the existing Bench choice. A Special card providing multiple Energy units moves once, intact. Typed transfers select only eligible providers, not unrelated Colorless Special Energy. Basic units use existing conversion-aware movement and retain their original type and temporary conversion provenance. Preserve damage when the Bench is empty and the attack has no alternate effect; Lt. Surge's Electabuzz Electric Current explicitly discards one Lightning-providing Energy card if the Bench is empty. Malamar Energy Slosh now offers the printed option to decline all-Energy transfer; preserve existing whole-stack Energy movement when accepted. Explicit Basic-only Hurricane/Flame Ball/Reflect Energy definitions are not broadened. Other generic and bespoke movement roots remain outside this pass. This uses stored card text; it is not an independent comparison with every original printed image.

## Converted Energy discard menu

Generic `discardEnergyCard` choices now enumerate projected Basic Energy types (as the payment and discard resolvers already do), rather than raw attached types. Houndoom Flamethrower is legal when its Fire cost is provided by a temporarily converted Water Energy, and discards that original Water unit. Crunch offers the converted type on the opposing Active and discards the original type. No additional relaxation of actual attack requirements or Trainer discard costs. The previous post-attack optional-effect fixes remain unchanged.

## Tests

New `v08173-energy-movement.test.cjs`: 92 bilateral actual-attack regressions. Initial 72-case movement suite reproduced 60 failures on v1172; 72/72 after correction. Another 16 cases cover only-Special sources, no Bench, converted movement, Electabuzz fallback and Basic-only negative controls. Four converted-discard cases reproduced failures before the projected-choice fix, then passed. Final focused 92/92. The new suite is wired into the existing Gradle audit and full release-preparation gate. Empty-board audit: 20,022 positive-damage attack records, 38 flagged, zero exceptions (unchanged). This diagnostic cannot establish full effect resolution. Further partial multi-Energy discard, compound and generated-only effects remain open; Android acceptance pending.

Historical outcome sweep: 1,393/1,394 initially passed (21 historical test files). The single failure was the Aquapolis suite's retired Android version offset (6980); v1172 already used 7000. Aligned the historical assertion with the shared current version invariant, then reran its entire suite 9/9. No gameplay assertion was changed.

Final release gate: 1,146 focused + 195 historical = 1,341/1,341 passed, clean shell exit 0. Shared version guard, Gradle source audit and 30 release contracts passed. Separately, the original v1171 archive's 544-file manifest verified before the cumulative patch application check.
