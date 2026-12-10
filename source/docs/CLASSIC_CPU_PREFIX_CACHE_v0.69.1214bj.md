# Classic CPU exact sampled-prefix reuse — 1214bj

## Scope
A failed wide Expert search can restart from its existing prepared sampled roots. Previously a retry applied identical early actions again. Cache the successful child state and child memo per exact parent memo and legal action index; only reserved risk-aware adaptive Expert uses this cache. The first three simulated actions are eligible, with at most 64 insertions for the entire decision. No eviction of early entries, cross-world merging, or persistence across decisions. Sandbox branches continue to detach the normalized legal state/menu before mutating. Cache hits do not discount node usage or bypass time checks. Diagnostics report counts only, not hidden identities.

## Evidence
Six focused tests and 36 related recovery, telemetry, reuse, efficiency, incremental and reserved-search tests passed. Frozen/interrupted clock comparison with the previous source on both seats (same seed pair, same fixture):

| Cut clock call | Logical expansions | Actual engine calls | Reused | Depth |
|---|---:|---:|---:|---:|
| 8 | 104 | 100 | 4 | 5 |
| 12 | 110 | 100 | 10 | 5 |
| 20 | 122 | 104 | 18 | 5 |

All six reports matched BI except the additional aggregate cache counters. These are deterministic simulated engine-call counts, not a real-time benchmark or a win-rate result. Retaining up to 64 snapshots trades bounded extra memory for less repeat work; cap and depth are conservative implementation choices, not tuned for a device. APK, generated-catalogue CI, real-device latency and wider matched battles remain unverified.
