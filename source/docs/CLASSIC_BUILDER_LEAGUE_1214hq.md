# 1214hq — Classic builder league pilot

This is a development audit, not a change to live deck generation, battle AI, or difficulty. The current 1214hp player builder is compared with 1214hg (before the overhaul), using the same current card catalogue, current battle engine and synchronous Intermediate policy on both sides. A second comparison uses current Competitive versus current Random. The two historical builder modules were checked against 1214hg Git blob IDs (`9fed0eedeeba7ba39a42409d7a7e2b1d3bbdb21a`, `44cbfea34f789993dad3164c9ae31780420b6fc8`); shared modules in the local historical test loaded the current unchanged dependencies. Current module hashes are in the JSON reports. This is not the live Expert worker policy or difficulty calibration.

Generation seed 13, battle seed 795, four comparison candidates, four seat/start permutations for every pair. Restricted twelve-set pool, four owned copies of each eligible print. Exact selected decks and Energy plans are retained. Each game uses the same current engine and synchronous policy; legal actions are checked. No invented moves or adjudicated turn-limit outcomes count as wins. The script is opt-in; it is not an APK preBuild dependency.

| Type | Revised vs hg | Revised vs Random |
|---|---:|---:|
| Water | 1–3 | 3–1 |
| Lightning | 0–4 | 0–4 |
| Fire | 4–0 | 4–0 |
| Darkness | 3–1 | 4–0 |
| Darkness/Fighting | 0–4 | not tested |
| Water/Lightning | 3–1 | not tested |
| Fire/Grass | 2–2 | not tested |
| Psychic/Metal | 4–0 | not tested |
| Total | 17–15 | 11–5 |

All 48 games completed without turn-limit adjudications, action caps or engine errors. All 24 selected deck snapshots passed ownership, legality, Energy and requested type/pool checks (the revised four single-type lists repeat between the two reports). The current heuristic ranked the revised decks above the old decks in every pair, but that did not guarantee winning. In particular, Raichu (276) lost to Luxray (254) and Zeraora (230) in all four fixtures each. Wailord ex and Stonjourner VMAX also lost their baseline comparisons. Use these as regression fixtures, not general conclusions about the species. A single generation seed and battle seed with mirrored seats is a pilot, not independent samples or proof of improvement. Add more held-out seeds and collection sizes before adjusting weights, and separately measure difficulty with the real live CPU policies.

Reproduce using a Git worktree of the original revision (the checked-out 1214hq script uses its current engine; on a later version results may differ):

```sh
git worktree add --detach ../lucky-dex-1214hg 8da6e8b587437c790e7c2061c5a5eb2168035023
node source/scripts/audit-classic-builder-league.cjs --baseline-assets=../lucky-dex-1214hg/source/app/src/main/assets --out=builder-baseline.json
node source/scripts/audit-classic-builder-league.cjs --reference=random --case-limit=4 --out=builder-random.json
```

For wider samples add `--generation-seeds=13,47 --battle-seeds=795,796`. Use `--difficulty=Advanced` to change the identical synchronous tier on both sides, not to compare live tiers. Failed generation stops with an error; incomplete games are reported separately and return nonzero. Existing `audit-deck-battles.cjs` uses competitive/random internal labels for the two seats; this report maps those to revised/reference. The CLI supports `--max-actions` and `--case-limit` for smoke runs. Historical raw reports are committed alongside this note.
