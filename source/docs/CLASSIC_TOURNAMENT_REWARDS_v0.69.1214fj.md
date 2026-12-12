# 1214fj — Classic owned tournament rewards

Requires FI. Android version unchanged. Owned-play only. Test Lab, normal Classic battles and Pocket retain their existing reward policies.

## Provisional schedule

| Result | Lucky Coins | Dust |
|---|---:|---:|
| Beginner win | 25 | 5 |
| Intermediate win | 40 | 10 |
| Advanced win | 60 | 15 |
| Expert win | 80 | 20 |
| Championship bonus (additional) | 100 | 40 |
| First championship of each tournament structure (additional) | 100 | 50 |

Classic Cup first clear: 405 coins / 140 dust; repeat: 305 / 90. Expert Gauntlet first clear: 440 / 150; repeat: 340 / 100. Endurance first clear: 545 / 175; repeat: 445 / 125. Second Chance losses, draws, interruptions and abandonments do not pay; previously earned round rewards remain. No packs, cosmetics, restriction multipliers, or achievement integration yet. These amounts are provisional and require device and economy balance testing. First-format clear is based on archived format ID, not arbitrary preset names; earlier owned championships count as cleared, and pre-FJ results are not retroactively paid.

## Save contract

Use existing `state.profile.coins`, `state.profile.dust` and the existing `root.save()` single localStorage JSON payload (app-v0167.js). Tournament checkpoint computes reward only for a newly appended player victory following the same checkpointed in-match ID; validates locked snapshot and monotone event prefix. Current owned envelope stores bounded receipts matching won rounds; completed cup history prevents replay of archived IDs and establishes first-format eligibility. Balance and checkpoint are published together, before serialization. Failed non-required writes retain the pending pair in memory and show SAVE PENDING; retry serializes both without paying again. Required failed writes restore prior envelope and profile. A process killed before a successful write can lose unsaved progress and its payout, not separately persist one. Receipt validation uses the initial schedule: retain its constants or add schedule-version-aware validation before changing values. No claim of protection against manual save editing, external save rollback, or hostile script injection. Existing corrupted receipts fail closed and preserve data. No new payment on migration or history-only checkpoint.

## Evidence

135/135 combined ER–FJ ruleset, tournament and existing CPU gate compatibility tests passed, including 8 new tests. Real battle engine victories (scripted/passive opposition) tested in owned and Lab modes, including final-round championship, failed save, retry and restart. Other format schedule and migration tests use scripted legal lifecycle outcomes. 30/30 release contracts and copy-generator parity passed. Full APK/Android, competitive difficulty, economy balance and all historical tests not rerun. FI source baseline matches local installed FI manifest; GitHub FI commit b8de7d73f940aa4f728e06b53d451e814b42e7ea build was in progress at check.

## Suggested device checks

1. Back up the save; install the successful FJ APK over the existing app, not by uninstalling it.
2. Test normal Classic tournament: note wallet balances before and after first win, loss/draw, and a complete cup. Confirm exact payouts and records; retry/resume after app restart.
3. Test Lab with unlocked cards; no wallet change. Try a restricted Mystery Cup and Second Chance.
4. Watch generation latency, CPU search timings, legal actions, locked rosters and app responsiveness. Capture screenshots/deck lists and exact card IDs for issues. Do not delete a working save to resolve a failure.
