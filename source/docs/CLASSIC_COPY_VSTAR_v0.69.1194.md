# v0.69.1194 — copied VSTAR resolution

- Alakazam Star EX14-99 and Mime Jr SV4PT5-31/157 could mark a copied VSTAR power as consumed before the common resolver checked it. This blocked its damage and effects. The common resolver is now the sole consumer for these paths.
- Skill Copy also revalidates its physical discarded donor and current printed copied Energy cost and GX/VSTAR availability at confirmation, before starting any staged payment.
- Both sides tested using Charizard VSTAR Star Blaze, with unused/used marker, stale donor, stale Energy cost and stale marker. Existing source-selection restrictions remain intact.
- Original 14-case fixture: 6 passed on unchanged 1193, 14 after fix. Expanded: 20/20. Historical related sweep: 401/401.
- 1192 failed exactly the same 24 regenerated Foul Play/Nightcap assertions as 1191, addressed by the cumulative 1193 generator correction. This release does not change card generator definitions.
- Remaining: nested copy-of-copy support, wider cross-era copied attack handling, generated catalogue, CI/APK and device validation.

Full local release gate: 3,185/3,185 (2,990 focused + 195 historical).
