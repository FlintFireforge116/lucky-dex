# Source audit — v0.69.1214 snapshot

Read `source/AGENTS.md`, `source/docs/LUCKYDEX_MASTER_RULES.txt` and `source/docs/LUCKYDEX_ACTIVE_ROADMAP.md` first. The existing active roadmap remains authoritative; the foundation roadmap is a proposal for subsequent work. This audit does not supersede locked rules.

## Verified configuration
`source/app/src/main/assets/tcgp-battle-core.js`, RULE_PROFILES (lines 294–297): Classic 30 cards, 7 opening, 5 physical Prizes, 8 hand, 3 default Bench, first-turn Energy true; Pocket 20 cards, 5 opening, 3 points, 10 hand, 3 default Bench, first-turn Energy false. Bench can change via effects. Master rules §3.1 records unresolved older 5-Bench/4-point design; do not silently change it.

Classic §3.2: generated Basic Energy separate from starting deck; normal Zone and hand attachments independent; visible queue binding; Special Energy physical; generic searches physical only; explicit Basic Energy search may use eligible Zone; top-N physical only; discarded Basic Energy ledger distinct; recover to exact destination. §3.4c: draw at full hand leaves card in deck; mandatory returns/prizes retain newest, oldest overflow goes to bottom of owner's deck. Core drawCard/enforceHandLimit lines 239–268 corroborate. §3.5: Prize zone separate; draw deck can grow beyond 30. §3.1: default two same-name copies, owned cards outside Test Lab. These are documented rules, not a fresh execution test of every effect.

## Card-level evidence
Classic and Pocket directories contain actual exported runtime card records, grouped by set, including structured effects, support status, eligibility, attack and ability text where supplied. Missing text is not proof of no printed effect. FULL is source metadata, not independent verification. Pocket print map preserves collectible-to-gameplay identity. `hand-threshold-review.json` is a narrow text heuristic, not exhaustive: it misses number words, alternate wording, effects without text and indirect thresholds. Review each hit against engine and printed source before any change.

Confirmed documented exception: Unown HAND (sm8-91) requires 35 cards; normally unreachable under 8 cap; master rules explicitly preserve printed threshold. Eevee & Snorlax-GX (sm9-120, sm9-171, sm9-191, smp-SM169) Megaton Friends-GX draws toward 10, capped at 8; preserve printed text. Distinguish unreachable activation from a capped draw target. No automatic rebalance.

## Next audit gates
1. Compare all exported effects with printed sources, including missing text; record card ID, clause, conversion, engine handler, bilateral fixture, decision status.
2. Review bench thresholds (default 3 but dynamic), prize counts, opening timing, Energy source/destination, physical card identity, multi-Active adaptations, format-only mechanics and copied attacks. Never flag a threshold as impossible without considering legal dynamic state.
3. Review arcade core modules and existing balance documents; capture reward/time distributions and first-clear vs replay. Review adventure data provenance and existing regional design before adding main-game data.
4. Link every confirmed exception to tests; preserve prior locked decisions and mark conflicts explicitly. Update index and catalogue on each content release. No claim of full behavioural coverage yet.
