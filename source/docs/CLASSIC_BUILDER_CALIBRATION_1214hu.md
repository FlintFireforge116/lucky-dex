# Classic builder independent-seed calibration — 1214hu

No live builder, optimizer, CPU, engine, economy, Android numeric version, or save changes. This follow-up separates two questions rather than pooling incompatible opponents. All 32 games finished, no unresolved outcomes, action/turn caps, draws or engine errors. Every pair uses four seat/starting-side permutations, the same synchronous Intermediate AI for both sides, the same 24-set pool as the extended league and four owned copies per eligible print. Historical report builder, optimizer, engine and policy fingerprints match the supplied HT source. Frozen decks were revalidated using the current league's ownership, draft, type and Energy checks.

| Cohort | Theme | Competitive/revised wins | Reference wins |
| --- | --- | ---: | ---: |
| Frozen 1214hs pair, new battle seeds | Fairy | 2 | 6 |
| Frozen 1214hs pair, new battle seeds | Darkness/Fighting | 2 | 6 |
| Fresh current Competitive vs current Random | Fairy | 6 | 2 |
| Fresh current Competitive vs current Random | Darkness/Fighting | 4 | 4 |

The historical baseline source was not present in the supplied archive. The frozen cohort replays the exact saved seed-83 decks against the saved 1214hg reference decks with battle seeds 4219 and 6827. The fresh cohort generates both styles at seeds 127 and 251, with battle seeds 4219 and 6827 respectively. These are two independent generation samples per theme and one frozen pair per theme; games sharing the same decks are correlated. The two cohort win rates must not be combined or interpreted as an independent new-deck comparison against HG. Neither uses live Expert search.

## Diagnostic leads, not proof of causation

- Frozen Fairy: identical Pokémon composition on both sides (Sylveon-GX focus); revised opening board mean 1.25 vs reference 3.00, despite the same Basic counts. Trainer mixes and seeded draw order differ. Do not interpret this as proof of a Basic-count defect. Fresh Fairy wins 2/4 and 4/4, retaining the same Competitive Pokémon core in both seeds.
- Frozen Darkness/Fighting: Kingambit focus reached play and attacked in 2/8 matches; reference Regirock-EX reached play 8/8 but never attacked (support anchor, not evidence of a failed attack plan). Revised average Trainer plays 3.38 vs 8.25; its opening board mean 1.25 vs 2.25.
- Fresh Darkness/Fighting: Competitive selects the same Kingambit/Gengar Pokémon core as the frozen deck in both seeds. Seed 127 wins 4/4 vs Throh-focused Random; seed 251 loses 0/4 vs Zoroark ex-focused Random. Kingambit reaches play in 3/8, attacks in 1/8, and Competitive averages 3.25 Trainer plays vs Random 6.50. Its score is higher in both pairs (237 vs 225, 234 vs 198), so score alone is not a strength guarantee. It also attacks earlier on average, so this is not simply a universal tempo deficiency.
- Next: inspect alternative candidate anchor selection and actual setup/Trainer support for the repeated mixed-type evolution core; compare any proposed bounded adjustment on identical held-out fixtures. Keep live behavior unchanged until matched evidence supports a change. Do not penalize support anchors for not attacking. Device generation timings still outstanding.

## Reproduce

From repository root, use unused output paths:

```sh
node source/scripts/audit-classic-builder-calibration.cjs --cohort=frozen --theme=Fairy --out=frozen-fairy.json
node source/scripts/audit-classic-builder-calibration.cjs --cohort=frozen --theme=Darkness+Fighting --out=frozen-darkness-fighting.json
node source/scripts/audit-classic-builder-calibration.cjs --cohort=fresh --theme=Fairy --out=fresh-fairy.json
node source/scripts/audit-classic-builder-calibration.cjs --cohort=fresh --theme=Darkness+Fighting --out=fresh-darkness-fighting.json
```

All four recorded reports are included. The frozen runner rejects fingerprint drift so later builder/engine changes cannot be mistaken for this same experiment. Fresh reports record current fingerprints. Metrics include counts of observed readiness, anchor appearance and attacks (missing observations stay null, not zero), starting-style splits, Trainer plays and remaining prizes. No unfinished or adjudicated games contribute to metrics. For an independent new-deck HG comparison, obtain the historical worktree documented in `CLASSIC_BUILDER_LEAGUE_1214hs.md` and run the existing extended league for case offsets 5 and 9 with new seeds; this was not executed here.

61/61 focused Node tests passed, including three new calibration regression cases. CI and Android device acceptance remain unverified.
