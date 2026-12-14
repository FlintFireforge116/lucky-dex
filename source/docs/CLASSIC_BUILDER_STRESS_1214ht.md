# Classic builder stress and acceptance — 1214ht

No live builder/optimizer, CPU, battle, ownership, or reward changes. The visible suffix advances to ht; numeric Android version remains 0.69.1214. Extend the existing offline composition stress tools with the real four-candidate Classic comparison path (normal cooperative budget, no simulated matches). Audit every successful candidate before interpreting the selected deck, including physical draft ownership, engine validation, requested type representation, Energy, selection evidence and strict ruleset validation. Repeated identical candidates are legal but deduplicated by the actual optimizer. Timing excludes post-build audit work; elapsed time includes generation, scoring and optimizer yields. No hard timing deadline is claimed.

## Results on the supplied 1214hs source

Seed 2027, synthetic four-copy ownership of 20,001 eligible non-Basic-Energy prints across 178 sets, except where deliberately restricted. Node 22 Linux host; other test jobs ran during parts of the measurement, so timings are observational, not isolated benchmarks or Android timings.

- Existing extended composition matrix: 30/30 feasible builds, one expected rejection, zero hard issues/exceptions. Median 971ms, max 2203ms.
- Existing constrained matrix: 22/22 feasible builds, two expected rejections, zero hard issues/exceptions. Includes one/two-copy limits, rarity and Basic-only filters and all four CPU deck difficulties on vintage and modern pools. Median 92ms, max 352ms.
- Actual comparison: 40/40 feasible cases, four expected rejections, zero invalid candidates, exceptions or unexpected rejections. 176 attempts, 160 successful legal candidates (not necessarily unique), 157 distinct-within-case candidates compared. Every case attempted all four candidates. 22 mono-archetype cases, eight mixed cases, four limited-ownership cases, six strict ruleset cases (including all-Pokémon) and four impossible cases. No case exceeded 12 seconds on this run; overall p50 3654ms, p95 5464ms; slowest Colorless Random 10519ms. Full mono-archetype p50 3997ms; mixed p50 4073ms. Restricted owned max 288ms, strict rules max 177ms. Do not interpret these as device guarantees. Separate exploratory restricted runs also passed but are not counted here.
- Existing static synergy review flags remain (141/900 and 127/660 selected slots respectively in the older two matrices); they are review signals, not proven defects or battle outcomes. Do not tune from these counts alone.
- 70/70 focused regression tests including five new cases; new tests separately rerun 5/5 after journal option added. Release parity 30 contracts, copy generator parity and Android version invariant pass. Full APK CI, device latency and independent-seed tournament calibration remain outstanding.

## Reproduce from repository root

```sh
node source/scripts/stress-classic-decks.cjs --extended --seeds=2027 > broad.json
node source/scripts/stress-classic-constrained.cjs --seed=2027 > constrained.json
node source/scripts/stress-classic-builder-comparison.cjs --seeds=2027 --journal=ht-2027.ndjson --out=comparison.json
```

Use a fresh journal path (append-only per completed case, refuses existing file); `--case=full/Colorless/` or `--case=rules/` selects a prefix. `--fixed` disables the cooperative comparison deadline for controlled comparisons, not a live-performance measurement. `--seeds=2027,2028` widens the deterministic sample. Nonzero exit on hard failures; intermediate candidate errors, duplicates and timings retained. The stored reports are the single completed seed-2027 runs (not all exploratory attempts). JSON options omit local output paths.

Next: independent generation and battle seeds for Fairy and Darkness/Fighting from 1214hs, actual Android generation timings and repeated-seed stress. No arbitrary further heuristic expansion; investigate reproducible failures first. This is evidence for the tested configurations, not an exhaustive catalogue or mechanical correctness certificate.
