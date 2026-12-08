# Classic seeded deck stress audit — v0.69.1167

This developer-only diagnostic extension reuses `scripts/audit-generated-decks.cjs`; no app runtime files, Android version, gameplay, collection data, release manifest or live CPU policy are changed. It is a first Phase 3/5 composition audit, not completion of the automated battle lab. Phase 4 strict shared Ruleset and live Android acceptance remain pending. Incorporate this evidence and the new diagnostic tests into the canonical roadmap at the next cumulative release.

## Reproduction

From `~/lucky-dex/source` with v0.69.1167 installed and Node available:

```sh
node --test tests/v08168-deck-stress-tool.test.cjs tests/v07791-generated-deck-audit.test.cjs
node scripts/stress-classic-decks.cjs --seeds=1701,1702 --extended --journal=stress-1701-1702.jsonl > stress-1701-1702.json
```

Use a new journal path for each run; the tool refuses to overwrite an existing journal. Each completed case is appended immediately. A report is written to stdout on completion, progress to stderr. The command exits nonzero if any unexpected generation failure or hard composition issue occurs. Expected empty-pool rejections are counted separately. Filter by `--style=random` or `--style=competitive`; reproduce one exact case with `--seeds=1702 --extended --case=mixed/Psychic+Fairy/random/1702`. Omit `--extended` for 18 single-type cases per seed. Ten distinct seeds yield 180 broad attempts; extended gives 310 attempts including ten deliberate empty-inventory cases. Larger matrices are optional, not run automatically during Android CI.

## Results (strict editor settings)

Source v0.69.1167, local Node v22.16.0, 20,001 battle/deck-eligible non-Basic-Energy prints. Seeds 1701 and 1702; fresh generated player decks, synthetic ownership four copies per eligible print. Both styles run in separate processes. Results in `docs/CLASSIC_DECK_STRESS_v0.69.1167.json`.

| Category | Cases | Generated | Hard issues |
|---|---:|---:|---:|
| Single type (nine types, both styles, two seeds) | 36 | 36 | 0 |
| Mixed type (four combinations, both styles, two seeds) | 16 | 16 | 0 |
| Vintage restricted sets | 4 | 4 | 0 |
| Modern restricted sets | 4 | 4 | 0 |
| Empty inventory | 2 | 0 (both expected) | 0 |

60/60 generated decks independently legal under existing Classic deck validation and selected-type coverage/required Energy checks; 2/2 expected failures; no unexpected failures, exceptions or hard evidence inconsistencies. 1,800 slots, 445 distinct prints, 403 normalized names, 113 sets represented, 60 distinct print and name deck fingerprints. Random 30 decks: 307 names, 330 prints; Competitive 30 decks: 244 names, 259 prints. These are observed sample frequencies, not targets or proof of improvement over v1166. No historical M Gardevoir-EX selected. Review flags: 108 compatible-attacker and 97 unclassified occurrences, across 328 slots (overlapping flags counted once per slot); no final-score rejections, missing ordinary Energy recipients, or inactive printed typed Energy bonuses in this sample. One plan warning: Quagsire's optional Fighting bonus in Water+Lightning Competitive seed 1701. Frequent Trainers: Tate & Liza 33/60, Ryme 26/60, Computer Search 24/60. Generic utility frequency is not itself a defect. 13/13 diagnostic regression tests passed (six new + seven existing audit tests); no new full release gate performed because production is unchanged. Timings are local and concurrent, not controlled mobile performance measurements.

## Limitations and discarded preliminary run

The initial 49-case exploratory run omitted the editor's `requireSelectedTypes:true`; it produced six mixed-type missing-preference alerts. Those are not evidence of a strict builder defect. All final cases use the strict setting and independent requested printed-type coverage checks. The initial 18-deck smoke test was legal but did not enforce the editor's strict flag. Do not combine those preliminary samples with the final matrix. The final audit reuses shared validation and synergy metadata rather than independently proving every effect. It does not yet cover arbitrary partial collections, all rarity/stage/era combinations, CPU deck difficulty, all themes, evolution exception semantics, generated-asset parity, or live battle outcomes. Compatible-attacker/unclassified flags indicate explanation review, not automatically dead cards. Next: larger held-out seeds, stricter owned/CPU/rarity matrix and real CPU-vs-CPU outcomes; turn confirmed defects into fixtures and continue Phase 4 Ruleset.
