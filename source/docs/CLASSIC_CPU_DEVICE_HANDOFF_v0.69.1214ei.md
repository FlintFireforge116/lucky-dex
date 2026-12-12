# Classic CPU device handoff (1214ei)

## Policy freeze

The calibrated preview is opt-in in Classic Test Lab. Use this profile for the device comparison; do not confuse CPU tactical difficulty with the separate generated deck difficulty.

| Tier | Calibrated preview |
|---|---|
| Beginner | Direct legal policy; no speculative search |
| Intermediate | Own-turn combinations; up to two searches per turn |
| Advanced | Up to three alternating turns; up to two searches per turn |
| Expert | Up to five alternating turns; shared turn budget, with bounded extra tactical searches when eligible |

Standard and Off retain their existing behavior. Outside Test Lab, the existing direct tactics remain unchanged. The combat-reserve candidate, reply diversity, strategic evaluator, opening coverage and Advanced tactical-order experiments remain offline. Retain their fixtures and tests for reproducibility rather than delete the implementations before the final selection.

## First device checks

1. Install the matching APK. In Classic Test Lab, choose Calibrated preview, then choose the tactical tier. Use a fixed saved player deck; keep generated deck difficulty and archetype as consistent as practical. This is a human playability check, not a controlled win-rate benchmark.
2. Play a match on each tier. Try a simple Lightning attack deck and an evolution/acceleration deck in particular. Confirm that setup, attack choices, Energy, KO promotion and end conditions resolve normally. Record any stall or conspicuously bad action with its board situation and card name.
3. Capture the result screen: tactical profile, end condition, search attempts, selections, depth, fallback reasons, worker failures, maximum and mean per-attempt time and maximum cumulative planning time in one turn (where available). Beginner direct intentionally has no search statistics. Move animations are not counted as search time; worker startup/waits are included. A zero-attempt session is distinct from an unavailable session.
4. Check that ordinary battles outside Test Lab are unaffected and that switching back to Standard or Off works for the next match. A failed worker must not prevent direct legal play. Report actual device delays separately from offline timings.

## Evidence and remaining gate

The completed EH combat-reservation comparison is stored in `CLASSIC_CPU_ADVANCED_COMBAT_RESERVE_COMPLETE_v0.69.1214ei.json`. One seed, one archetype and four matched seat/start fixtures: baseline Advanced 2/4, candidate 3/4; 10/35 versus 22/37 predictively selected attacks; 47,732 versus 42,274 Advanced simulated actions. Maximum host search time 2,971 versus 3,938 ms; maximum cumulative host planning per turn 5,115 versus 5,817 ms. Work reduction does not establish latency improvement. No candidate promotion; validate wider seeds/archetypes only if further tuning is warranted by device play. Five of six initial tier comparisons still predate EE's Psychic Embrace correction; do not describe the formal strength targets as met. Android performance and APK checks remain outstanding for this change. No normal gameplay or planner budget change in EI.
