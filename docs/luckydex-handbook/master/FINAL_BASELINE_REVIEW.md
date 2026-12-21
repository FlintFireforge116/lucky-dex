# Final baseline review — 21 December 2026

Evidence: supplied lucky-dex-main-2.zip; HTML appBuildVersion identifies v0.69.1214lm (Gradle versionName is 0.69.1214). This review supplements historical section snapshots and does not approve a new roadmap or change gameplay.

## Checks completed
- All 13 sections present; 338 handbook files before this patch; all 238 JSON files parsed; no missing relative Markdown link targets detected.
- Source index paths checked for CPU (43 historical documents and 149 tests), deck builder (109), Pocket (190), Adventure (201), economy (98), collection (297), UI related files (117). Collection indexed SHA-256 hashes matched. Deck-builder paths may be relative to source/ rather than repository root.
- Core RULE_PROFILES: Classic 30/7/8 deck/opening/hand, default Bench 3, five physical Prizes, first-turn Energy enabled; Pocket 20/5/10, default Bench 3, three points, zero physical Prizes, first-turn Energy disabled. Dynamic Bench effects remain possible. Historical policy conflicts are not resolved by this observation.
- Builder: restrictedRosterPolicy and restrictedRosterIssue, reserve before Trainer filler, targets 10/5 and minimum 8/4, capped-Basic evolution deepening. Explicit focus, retained cards, opponent difficulty, basic-only, theme/rarity and incompatible composition exemptions retained.
- UI: 59 stylesheet references in index.html and 60 CSS files under assets.

## Executed tests
105 passed, zero failures/skips, across these 13 test files, using node --test from repository root:

- `source/tests/v08214ll-restricted-roster.test.cjs`
- `source/tests/v08214lh-cup-presentation-rewards.test.cjs`
- `source/tests/v0343-pack-policy.test.cjs`
- `source/tests/v08214im-dust-card-redemption.test.cjs`
- `source/tests/v08214jc-pocket-cups.test.cjs`
- `source/tests/v08214ig-arcade-reward-calibration.test.cjs`
- `source/tests/v08120-cpu-planning-foundation.test.cjs`
- `source/tests/v07195-classic-hand-cap-and-tools.test.cjs`
- `source/tests/v069140-unown-hand-words.test.cjs`
- `source/tests/v08214io-special-pack-tickets.test.cjs`
- `source/tests/v08214it-ticket-pull-targets.test.cjs`
- `source/tests/v08214je-set-mastery.test.cjs`
- `source/tests/adventure-move-data.test.cjs`

## Remaining limitations
Historical baseline labels describe original evidence, not absence of the lm archive today. Do not globally relabel historical claims as verified. The master rules header still describes its historical 1207 baseline; this review records the newer inspected source without rewriting locked policy. Active roadmap remains authoritative. CPU-OBS-001 root cause remains unknown. Card registers are candidate inventories, not individual outcome certification. Full catalogue freshness, every card effect, every arcade rule, Adventure map/encounter inventory, all economy transactions, all source indexes, full Node suite, APK and device behavior were not exhaustively revalidated. No new design decisions approved.
