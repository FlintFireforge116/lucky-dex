# Source audit procedure

1. Record commit SHA and clean/dirty status. Enumerate tracked source, docs, data, tests and workflows. Identify authoritative rule constants and engine entry points for each format.
2. Extract actual deck/hand/bench/prize limits, energy rules, turn transitions, effects, card identifiers and format filters. Record exact source location and test evidence. Reconcile existing minigame rules rather than replacing them.
3. Enumerate every card print from actual datasets. Compare printed and effective text; identify unsupported effects and impossible quantities. Search numeric and spelled-out thresholds, not just ten. Review structured effects as well as text. Include trainers, energy, abilities, attacks and custom cards.
4. Create machine-readable registry with stable IDs and explicit coverage status. A card is not verified merely because its text was indexed. Test representative shared handlers and every unique exception; map each print to its handler and test.
5. Audit all non-TCG modules, persistence, UI and economy. Record existing docs, discrepancies and missing tests.
6. Produce coverage totals: prints discovered, verified, adapted, unsupported, ambiguous and unreviewed; rules verified by subsystem; unresolved decisions. Never claim 100% without reconciled denominators.
7. Add CI checks for registry schema, duplicate IDs, stale references and changed mechanics without updated docs. Start report-only until baseline is complete.

This package contains no source scan results because the current source was not accessible during preparation. The first follow-up must be a source-backed audit, not a claim that the rulebook is complete.
