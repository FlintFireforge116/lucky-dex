# Classic constrained deck and battle stress audit — v0.69.1167

Developer-only follow-up to `CLASSIC_DECK_STRESS_v0.69.1167.md`. Requires the previous Deck Stress Audit pack. Reuses the existing composition auditor, strict editor flags, actual CPU deck generator and headless battle replay. No runtime code, APK version, reward system, manifest or canonical production rules changed. Incorporate this evidence into the active roadmap on the next cumulative production release; Phase 4 Ruleset, Phase 5 full quality lab and Android acceptance remain outstanding.

## Reproduction

```sh
node --test tests/v08168-constrained-stress.test.cjs tests/v08168-deck-stress-tool.test.cjs tests/v07791-generated-deck-audit.test.cjs tests/v07795-deck-battle-audit.test.cjs
node scripts/stress-classic-constrained.cjs --seed=1801 --battles > constrained-1801.json
node scripts/stress-classic-constrained.cjs --seed=1803 --battles > constrained-1803.json
```

The two supplied JSON reports contain all exact selected print quantities, ordered generated cards, selection audit records and battle results. Replay a saved snapshot with `--seed=1801 --snapshot=constrained-1801.json --battles` (match the snapshot's generation seed explicitly; the battle seed is generation seed + 1). `--case=cpu/modern/` filters composition cases by prefix; `--journal=NEW_PATH` records cases and battles as they complete and refuses overwrite. A filtered/incomplete snapshot omits pairs whose required tiers are absent or failed; inspect battle counts before drawing conclusions. Composition defects and battle exceptions trigger nonzero exit; inspect the separate unresolved count for caps and other incomplete outcomes. The existing battle auditor canonicalizes deck order before shuffle, checks AI choices against actual legal actions and independently applies through the shared engine. It retains last logs for incomplete matches. No rewards or persistence.

## Composition results

Local Node v22.16.0, generation seeds 1801 and 1803. Vintage pool: Base, Jungle, Fossil, Team Rocket, Gym Heroes and Gym Challenge (557 eligible prints locally); modern pool: Surging Sparks (252 eligible prints locally). Limited ownership tests use all vintage prints, each with exactly one or two owned copies, not a random sparse collection. Impossible cases use the first five eligible vintage prints, one copy each. Rarity applies to the featured Pokémon only, preserving evolution parents and Trainers. CPU tests use the actual four-tier opponent generator; no ownership restriction on CPU decks beyond the test pool.

| Category | Passed |
|---|---:|
| One copy per vintage print, Water, both styles | 4/4 |
| Two copies per vintage print, Water, both styles | 4/4 |
| Common, uncommon, rare, ultra focus, modern Psychic, both styles | 16/16 |
| Explicit Basic-only, modern Psychic, both styles | 4/4 |
| Four CPU deck tiers, each pool | 16/16 |
| Impossible five-card ownership rejection | 4/4 |

44 legal generated decks, 4 expected rejections, 1,320 card slots, 113 normalized names, no hard composition errors, no exceptions or unexpected failures. No plan warnings or unsupported Trainer/Energy recipient flags; 138 unclassified and 51 compatible-attacker review occurrences (not confirmed defects). Tests cover quantity, named copy legality, pool, printed-type coverage, required Energy, featured rarity, Basic-only and tier eligibility. Rarity validation uses builder rarity classification, not a separate authoritative database.

## Actual shared-engine battle results

For each generation seed and pool, replay Beginner vs Intermediate deck and Advanced vs Expert deck with both seat assignments; player seat starts first, thus each deck starts once per pair. Same legacy Beginner tactical policy on BOTH sides to isolate deck construction from tactical depth. Battle seeds 1802 and 1804. Limits: 300 actions per game, 80 per turn. A turn-limit outcome is unresolved for comparative scoring even if the engine declares a winner. This is not a full factorial tournament across every tier pair, nor an evaluation of experimental planning horizons.

| Pair | Lower tier wins | Higher tier wins | Unresolved |
|---|---:|---:|---:|
| Beginner vs Intermediate | 3 | 5 | 0 |
| Advanced vs Expert | 7 | 1 | 0 |

16/16 completed, 1,541 successfully applied actions, 10 Prize victories, six no-Pokémon victories, no engine exceptions, illegal selections, no-action stalls or action/turn caps. This does not prove absence of transient loops or all possible illegal behavior. Advanced won 3/4 vintage and 4/4 modern against Expert; investigate exact deck construction, setup and matchup logs before changing tier policy. Both tiers are permitted to use the same card eligibility class, and narrow pools can restrict their differences. Four correlated mirrored deck pairs per comparison do not support a general strength estimate. In particular vintage Beginner produced only four Pokémon slots at both generation seeds; one ended in seven actions, which is an opening fragility review item, not a legality defect. Next: larger and full-pool tier matrices; measure opening reliability and advanced/Expert roster choices; use exact replays and held-out seeds; add persistent no-progress/choice diagnostics and targeted regressions for confirmed defects.

25/25 diagnostic tests passed (six new constrained fixtures plus 19 existing audit fixtures). Full production release gate not rerun because no production code changed. GitHub #1474 v1165 succeeded; #1475 v1167 and #1476 developer audit commit in progress at check. CI/device status remains separate.
