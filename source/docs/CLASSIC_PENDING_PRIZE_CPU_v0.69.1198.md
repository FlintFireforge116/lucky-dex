# Classic CPU pending Prize evaluation — v0.69.1198

## Reproduction and scope
The shared engine records a mandatory Prize queue when a Pokémon is knocked out. The player side enters `chooseClassicPrize`; the opponent auto-selects a position. The legacy evaluator previously counted only `prizesTaken`, undervaluing the same earned result when the human-side CPU used the engine. A Neo Lugia Elemental Blast fixture with an opposing backup and one Prize remaining reproduces the issue. The existing engine queue and Prize target are authoritative; no new rules or card definitions are required.

`publicPosition` also copied both sides' real face-down Prize cards, allowing a hypothetical attack to see an unknown identity. Preserve face-up cards; anonymize other positions before cloning. The tests use throwing accessors and Greedy Dice substitutions to detect identity reads and score differences.

## Correction
- Score outstanding mandatory claims on both sides, capped by remaining physical Prize positions. Already collected cards are not counted twice.
- Recognize a pending Prize-only win when both sides still have Pokémon, the other side has no outstanding claim and has not reached its actual target. Respect extra Prize requirements. Do not assert a guaranteed result during optional reactions or simultaneous elimination.
- No actual game state, manual menu, opponent auto-selection, Prize triggers, deck builder, card definitions or experimental multi-turn planner changed.
- The legacy evaluator still uses one projected sample for ordinary action ranking; this is not proof of certainty for coin-dependent outcomes. Separate deterministic KO checks and the experimental sampled planner remain intact.

## Validation
Initial identical six tests: 2/6 on v1197, 6/6 corrected. Expanded focused suite 14/14. Both sides, true final/nonfinal KO, score vs pass, legal choice, no mutation, hidden Prize traps, capped queue, extra target, opposing claims and unresolved effect boundary. Full release gate includes this suite in Gradle and Termux. Android/device and generated-catalogue CI are separate acceptance steps.

Final validation: full local gate 3,299/3,299, additional historical Prize/knockout suite 45/45, generator parity passed, diagnostic unchanged (20,022 attacks, 38 existing flags, zero exceptions).
