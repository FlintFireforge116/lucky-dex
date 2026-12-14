# 1214hm — Classic competitive resilience

Completed-deck comparison now rewards spare complete lines, independent affordable attacks, and bounded discard recovery. An independent backup is eligible at 40+ damage with at most two estimated setup turns (or 80+ damage with three); sustained damage and Prize exposure temper that credit. Recovery distinguishes hand return, Basic revival and deck recycling, and must match a featured evolution piece. No simulated KO, guaranteed draw or Prize refund is assumed. The ranked automatic builder gives compatible recovery Trainers a small diminishing-return preference. No forced partner substitution: the first trial reduced Water candidate quality and was rejected. Random, themed and CPU generation unchanged.

The existing `competitive-plan-profile` CI test file includes four added regression cases. Audit used four candidates per scenario per version in a restricted expansion pool, with matching seeds, using the same new scorer for both selections. These are heuristic scores, not measured win rates.

| Scenario | Previous selected score | New selected score |
|---|---:|---:|
| Water / 13 | 278 | 278 |
| Water / 47 | 278 | 278 |
| Lightning / 13 | 264 | 264 |
| Fire / 47 | 270 | 270 |
| Darkness / 13 | 253 | 253 |
| Darkness / 47 | 254 | 255 |

48/48 candidates passed draft ownership, battle deck legality and missing Energy checks. No selected score fell. Android and GitHub validation outstanding.
