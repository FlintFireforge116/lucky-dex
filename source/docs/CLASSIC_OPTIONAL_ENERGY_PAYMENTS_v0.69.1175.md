# v0.69.1175 — optional Energy payments and v1174 CI recovery

Baseline v0.69.1174 cumulative patch. GitHub Actions #1484 failed in `:app:auditBW1ForApk` (job 148111889070, `v07297-bw1-independent-audit.test.cjs`, expected knockout turn 9, actual undefined). All preceding workflow steps passed; Gradle stopped at a Node regression, not a Java compilation error. v1171 #1481 successful; #1482–1483 in progress on check. The user reported v1174 failed and v1173 still building. No Android acceptance is claimed.

The failure reproduces locally: Blue Flare is now a sequential mandatory physical Energy selection, so the old knockout assertion ran before the two choices completed. Update the test to resolve each legal Fire choice, verify one Fire remains attached and two Fire enter discard, then preserve both original knockout-turn assertions. Add the historical test to the focused release shell gate. Targeted independent BW1 suite 10/10; complete BW1 Gradle test pair included in the historical sweep. No removal of knockout assertions, no change to damage/KO timing for this test.

## Optional Energy bonus audit

Seven shared rules covering 26 local printings: Electricannon, Lightning Blast, Lightning Strike, G-Max Spiral/Parallel Spin/Ninja Spinner, Frozen Heat, G-Max Volt Tackle/Riotous Blasting/Chrono Burst, and Nature’s Judgment/Jungle Whip. Use the shared projected physical Energy references to gate both bonus choice and damage resolution; an empty eligible pool cannot award an unpaid bonus. Basic types projected by conversion count as their current type for eligibility and original type for discard/recovery. Spiral returns a selected physical Basic or Special Energy; when returning all Energy to hand or shuffling into deck, consume the actual Basic units via the conversion-aware helper, removing conversion records. Special Energy remains one physical card. Declining an optional payment preserves base damage and resources. Printed attack cost remains mandatory; use of Solar Power in tests is a fixture of existing cost reduction, not a new mechanic.

Initial bilateral 156-case test: 118 passed, 38 failed on v1174; 156/156 on corrected source. Expanded 342/342 includes missing resources, decline, paid bonus, conversion into and away from required type, exact physical Special card conservation, stale selection guard, original type return and conversion marker cleanup, and ordinary printed attack affordability. Both sides use the same engine. Stored-rule audit of local registered cards, not an independent official card-image review. No claim that every bespoke bonus attack, generated-only card or copied-attack path is covered.

Additional historical sweep: 3,080/3,081 test executions passed (overlap with the focused gate). Sole failure is the known missing locally generated XY Base/Flashfire catalogue assertion; unchanged and previously reproduced on v1173. No other historical assertion failed.

Exact CI BW1 pair independently rerun: 35/35 passed. The original failing assertion reproduced on untouched v1174.

Final release gate: 1,585 focused + 195 historical = 1,780/1,780 passed, clean shell exit. Version, Gradle source and 30 shared release contracts passed. Android APK and device acceptance remain unverified.
