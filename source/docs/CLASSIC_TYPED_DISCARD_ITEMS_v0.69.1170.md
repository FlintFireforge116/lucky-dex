# Classic typed discard Items — v0.69.1170

User reported that Metal Saucer was unavailable with an Archaludon ex Active, Archaludon ex and two Klinklang on the Bench, and two total discarded Energy; suspected a prior normal hand attachment. The screenshot does not identify the discarded Energy types, and prior locks/effects are unknown. No exact reproduction of the installed state or Android test is claimed.

## Repairs
- Simple fixed-type single mandatory discard-to-Bench Items with no additional conditions/benefits now enumerate exact legal Bench positions and attach directly on execution. Includes both Metal Saucer and both Wondrous Patch prints. Shared effect handler still checks recipient and consumes the actual discarded Basic Energy; compound, optional and variable effects retain their existing flow.
- Shared `neoDiscardAvailable` and `neoTakeDiscard` recognize physical Basic Energy metadata through `energyType || subtype`. Eight HGSS Basics have `energyType` but no `subtype`; tested actual Metal and Psychic prints. Ordinary typed `sm12DiscardAttach` eligibility now shares the same availability helper. No new Special Energy recovery eligibility.
- Invalid drag and hand inspection report missing matching Basic Energy, missing matching Bench recipient, or another current restriction instead of a generic error alone. The board counter still totals all discarded Energy.
- Neither normal hand nor normal Energy Zone allowance is consumed/reset by Item effects; independent printed restrictions still apply.

## Validation
21 new targeted tests passed: real normal attachments followed by Saucer on both sides, both prints, duplicate-name Bench slots, repeated Items, physical HGSS Metal/Psychic, ledger conservation, correct restrictions, stale action rejected before spending Item, both Wondrous Patch prints and UI target mapping/hints. CI #1478 (v1168) and #1479 (v1169) were running when checked. APK/device validation pending. The catalogue-wide secondary effect audit is not completed by this release.

Final release gate: 862 focused + 195 historical = 1,057 tests passed; 174 additional historical Sword & Shield / Phantasmal Flames tests passed. Version, Gradle source and 30 shared expansion contracts passed.
