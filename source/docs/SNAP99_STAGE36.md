# SNAP99 Stage 36 — playable development handoff

Requires exact Stage 35 source. 98/103 battle-enabled prints, all 63 original species. This deliberately ends the prolonged activation gate for the three specified designs and moves historical edge cases into playtesting. No version bump.

- Cubone Tree and its cosmic print have matching printed rules, ordinary Stadium play and actual Discovery registration. Existing recovery machinery is reused. Same-name Stadium restrictions and combined four-copy limit tested.
- Professor Oak's Evaluation is registered as an ACE SPEC Supporter using existing normal action routing, atomic simulation and committed score UI. Preserve maxDeckCopies=1 in the catalogue mapping and validate against another ACE SPEC.
- Optional purely allied Energy redistribution now stops at a legal Skip/Done in isolated Evaluation simulations instead of cycling the same Energy indefinitely. Magneton's Floating Spin revealed this issue. Ordinary attack choices are unchanged. Other demonstration choices remain provisional first-legal choices.
- Replace obsolete gate assertions and remove temporary Evaluation registration from tests; add real catalogue and normal play checks. All 69 enabled Pokémon prints were exercised as the acting side's Active against Rapidash, on each side, with and without attached Energy (276 scenarios). These are smoke tests for completion, not exhaustive scoring proof.
- Includes the Stage 35 regression file omitted from that ZIP due to a packaging manifest error. Existing Stage 34 regression file is left untouched.

## Verification
14/14 new test cases (including the 276 scenarios), 1050/1050 cumulative Snap tests. The five intentionally unfinished catalogue slots remain gated. Full historical compatibility, mobile rendering, CPU timing and APK/CI build are not certified.

## Playtesting boundaries
Cubone Tree may still auto-recover in rare nested legacy sequences and some bespoke discard paths remain unaudited. Evaluation may reject unknown rarity or an incomplete demonstration, with atomic rollback and no loss of card/RNG; historical damage/status scoring coverage is not exhaustive. Choice policy and rarity mapping remain provisional. Fix specific issues found in real play rather than hold the three cards back indefinitely. The master notebook retains original designs and appends this current status.
