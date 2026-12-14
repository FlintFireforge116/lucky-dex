# Classic builder extended holdout · 1214hs

## Method
- Current 1214hr builder/optimizer versus pre-overhaul 1214hg, with the current synchronous Intermediate AI and Classic engine on both seats.
- Extended profile: 24 named expansions, 12 configurations, four owned copies per eligible print; fixed four-candidate comparisons; generation seed 83, battle seed 3671.
- Four fixtures per pair, balancing seating and actual starting side. No live Expert search or opponent difficulty changes. All 24 selected decks passed the league's draft, ownership, selected-type and Energy validation before simulation.
- Results: 37 revised wins, 11 reference wins, no draws, engine errors, unresolved matches or turn-limit adjudications. Eight configuration wins, two ties, two losses. Fairy and Darkness/Fighting are still weak in this sample (1/4 each). The sample has just twelve distinct deck pairings; repeated matches are not independent evidence of general win rates. No new live heuristic tuning was done.
- Full report: `CLASSIC_BUILDER_LEAGUE_1214hs_EXTENDED.json` contains all deck lists, matched fixtures, battle metrics and content hashes. Older 1214hq pilot remains unchanged.

## Reproduce
From a repository with the historical commit available, create a separate worktree (choose an unused path):

```
git worktree add --detach ../lucky-dex-baseline-hg 8da6e8b587437c790e7c2061c5a5eb2168035023
node source/scripts/audit-classic-builder-league.cjs --profile=extended --baseline-assets=../lucky-dex-baseline-hg/source/app/src/main/assets --generation-seeds=83 --battle-seeds=3671 --out=extended-league.json
```

To run in four independent groups, use `--case-offset=0`, `3`, `6`, or `9` together with `--case-limit=3` and a separate output filename. Existing pilot default is unchanged. The checked-in report merges those four non-overlapping groups. This audit is deliberately separate from APK compilation.

Next: wider legality and generation performance stress; review the two weak matchup samples using independent seeds before any further tuning.
