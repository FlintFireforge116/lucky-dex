# Effect interception — stage 3 (0.69.1092)

Seven additional legacy effects now use guarded mutation operations:
- Power Pinch (Next Destinies): two coin flips still occur, protected Energy is not offered or removed.
- Twister (Great Encounters): Basic and Special Energy removals use shared operations, including resumed choices.
- Hidden Power (Unown L, Great Encounters): both discard piles respect Allergic Pollen, including resumed choices.
- Dark Flame (Neo Revelation): physical Darkness Energy recovery uses the guarded discard-card operation.
- Jamming Attachment (Lost Origin): opposing discard-ledger and physical Energy transfers require permission before attachment.
- Injection (Unified Minds): denied recovery cannot add a Prize or increase the opponent's Prize threshold.
- Dangerous Drill (Team Up): only eligible Special Energy is offered; Tool and Stadium branches remain independent. Trainer availability requires a legal target before payment.

Sixteen focused tests cover both sides, protected/unprotected cases, and resumed choices. No cards are newly enabled. The three remaining Neo Revelation Pokémon still require further auditing; Porygon2 is unchanged. No exact global backlog assertion added. The two known Neo Destiny legacy test failures documented in 1091 are outside this targeted preparation script; CI configuration retains all previous tests.
