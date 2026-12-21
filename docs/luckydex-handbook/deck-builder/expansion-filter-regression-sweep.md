# Expansion filter regression sweep (stage 3B)

Reapplied all Classic and Pocket expansion patches through Cup compatibility in order on the working tree.

- Combined targeted expansion, roster, Cup and editor tests: 79 passed, 0 failed, 0 skipped.
- Additional shared Cup builder, Classic Cup editor, SNAP99 discovery and Snorlax builder, Cup presentation/rewards and Pocket workspace tests: 84 passed, 0 failed, 0 skipped.
- Wider filename-selected suite (205 test programs) not certified complete. An older Florio UI test fails on a source-text assertion requiring an inline set-name expression. The original lm archive also lacks that expression; the current shared set picker contains the Florio label. This is evidence of a stale assertion, not a completed baseline test comparison. Do not waive or rewrite the assertion without testing actual rendering.

No runtime modifications or version increment. Full suite, browser/device verification and release remain pending.
