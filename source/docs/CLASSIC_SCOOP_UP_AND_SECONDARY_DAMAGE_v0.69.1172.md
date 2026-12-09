# v0.69.1172 — Full-stack returns and secondary damage outcomes

Baseline: supplied v0.69.1171 main archive, commit f86b913db9972e1edf4941a6c7f809f6a4845954. User reports 1171 APK building; no APK or Android acceptance assumed. The 1171 documented FireRed & LeafGreen Super Scoop Up regression reproduced locally (14/15 passed).

## Full-stack returns

The earlier full-stack paths for Neo/Expedition/EX6 and HGSS2 reprints could cancel an otherwise successful return when the receiving hand would overflow. Other paths used separate implementations. Route the 13 registered Super Scoop Up and three registered Scoop Up Cyclone prints through a shared Classic full-stack return, while retaining their own coin/no-coin and target routes. Preserve original Basic Energy type (including converted units), physical Special Energy and Tool references and attachment owner, and put the stack last so its cards survive overflow preferentially. The existing action-boundary eight-card cap sends older excess cards to the bottom of the deck. Preserve Base Set Scoop Up's different discard-attachment operation and ordinary Scoop Up Net. Unknown non-basic ledger types are preserved in the discard ledger rather than inventing cards. Do not claim changes to all other return-to-hand mechanics or all declaration-time targeting rules.

## Damage outcomes

New bilateral fixtures cover Crunch against Keep and Mist Energy, unprotected removal, Charge Beam recovery and Light Steps movement even when the opposing target is protected, and Houndoom's Flamethrower. EX Dragon Houndoom #34 incorrectly encoded FCC (Fighting + two Colorless); corrected to RCC (Fire + two Colorless), with 50 damage and real Fire discard. Verified against official Pokémon EX Dragon card dex, page 14: https://assets.pokemon.com/assets/cms/pdf/tcg/carddex/EX_Dragon.pdf#page=14 and https://serebii.net/card/exdragon/034.shtml. The raw cost correction also feeds existing derived deck metadata. No global relaxation of discard requirements. Empty-board effect-choice scan: 20,022 positive-damage attack records, 38 flagged (39 before), zero exceptions. This is not a catalogue-wide outcome oracle; remaining flags are review candidates.

## Validation

62 new scoop tests (32 bilateral crowded-hand cases, 26 tails, 2 extreme overflow, 2 Base Set negative controls); 26 new bilateral actual damage tests. Nine targeted historical suites passed 161/161, including the original EX6 failure. Both new suites and the EX6 regression are included in the release validation script and Gradle audit. Android acceptance and broader attack audit pending.

Additional static diagnostic: none of the locally registered positive-damage root `discardEnergyCard` effects with a strict typed self discard have a mismatch between that Energy type and the encoded attack cost after the Houndoom correction. This narrowly scoped pattern check is not an assertion about nested, bespoke or optional discard effects. Remaining empty-board flags: 21 direct attack requirements, seven sequence roots, four hand-discard roots and six bespoke/selected-target roots.

Additional final-source validation: 208/208 focused EX Dragon, EX6, secondary damage/return and v1171 tests; 88/88 further hand-cap and effect-interception historical tests. The first broad run reported 1,028 focused and 195 historical passing tests, but the shell script was edited during that run to add the new damage suite; its trailing shell read failed. Final unchanged broad run is the release gate.

Final unchanged-source release gate: 1,054 focused + 195 historical = 1,249/1,249 passing; shell exit 0, shared version guard, Gradle source audit and all 30 shared release contracts passed. Uploaded baseline manifest also verified all 544 hashes. Nine historical return suites re-run on final engine: 161/161. Device verification pending.
