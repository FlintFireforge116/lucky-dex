# Classic mixed-type Energy discard audit — v0.69.1177

## Scope and actual changes
- EX Unseen Forces Lugia ex (ex10-105) and both HGSS Lugia LEGEND halves (hgss1-113, hgss1-114): Elemental Blast, 200 damage, post-hit Fire/Water/Lightning Energy discard.
- Shared choice resolver uses distinct physical candidates, with projected Basic Energy types and live Special Energy eligibility. It previews removal on copied slots/boards and copied conversion ledgers, evaluates feasible remaining distinct types, then offers only choices that preserve the largest feasible payment. It recalculates on each committed removal; an unavailable type does not prevent partial post-hit resolution.
- Preserves Basic Energy original type on discard via shared mutation boundary, physical Special Energy UIDs, and existing attachment hooks. Mandatory prompts have no Done choice. The bespoke option UI does not yet use artwork-based Energy source choices.
- Luminous Energy can activate after another Special Energy is removed. Previewing removal, rather than matching a static table, ensures a valid payment remains available. No real board or RNG is mutated by the preview.
- Deliberately not migrated: Neo Genesis Lugia's explicit printed use cost, modern Lugia and other generic typed sequences, copied attacks, or general multi-target payment selection. These need their own tests.

## Validation evidence
- New bilateral 42-case suite: 10/42 on untouched 1176, 42/42 on 1177. Includes reserve Rainbow for missing type, two identical physical Rainbow cards, partial and empty eligible supply, surplus flexible Energy, Luminous activation, and no double-use of one Rainbow or removal of unrelated Colorless Energy.
- Historical 7-file sweep initially 99/100. The unrelated v07190 Energy Search assertion expected unconditional Zone retrieval, and reproduces 14/15 on the complete untouched 1176 test file. Corrected only the test to explicitly seed and assert both heads and tails, including coin log, physical supply count, hand count and unchanged generic search restrictions. Corrected file passes 15/15.
- Empty-board diagnostic: 20,022 positive-damage attack records, 38 flags, zero exceptions (unchanged). Not a legality oracle.
- Last confirmed GitHub Actions: v1171–1173 successful, v1174 failed (recovery included from 1175), v1175–1176 building. Local tests do not establish APK or Android device success.
- Final corrected historical sweep: 100/100. Full release gate: 1,775 focused + 195 historical = 1,970/1,970, clean exit. Version, Gradle source and 30 shared release contracts passed.
