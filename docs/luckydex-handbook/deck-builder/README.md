# Deck builder and synergy handbook

Baseline: uploaded pre-1214ll repository; 1214ll installer notes and reported 1214lm recovery are separate evidence. [CURRENT] means observed in baseline source; [REPORTED] means subsequent conversation evidence; [REQUIRED] means maintenance policy, not proof of implementation.

## Construction contract
[REQUIRED] A legal 30-card Classic deck is not necessarily a viable deck. Never relax ownership, exact print identity, copy limits, format scope, Energy restrictions or explicit player selections to make a deck look complete. Preserve manual specialist decks; automatic quality gates are not battle legality rules. Pocket uses its own rules and builder.

[CURRENT] `tcg-classic-deck-builder.js:1332–1418` normalizes rulesets, filters owned rows, checks pool and composition, generates within permitted Energy types, then validates the result. Fresh automatic builds attempt up to four cores; focused or retained drafts do not silently replace their anchor. Failed cores are excluded and seeded retries use a deterministic offset. Final guards check late-Prize attackers, sleep recovery, selected Pokémon types and Energy feasibility. Selection reports and recovery diagnostics are returned.

## Pipeline and source ownership
- `tcg-classic-decks.js` — draft validation (line 106), ownership and deck analysis.
- `tcg-classic-rulesets.js` — format filtering, composition and final validation.
- `tcg-deck-synergy.js` — shared semantic metadata and resource contracts; extend rather than duplicate.
- `tcg-classic-deck-builder.js` — family resolution (218), family Energy demand (312), competitive resource assistance (514), core shortlist (752), generation (1332, 1419).
- `tcg-deck-optimizer.js` — inspect separately when changing ranking or simulation; do not assume optimizer results prove battle strength.
- `tcg-classic-deck-editor.js`, `tcg-classic-deck-workspace.js` — player-facing draft and workspace.
- `tcgp-battle-decks.js`, `tcgp-deck-editor.js`, `tcgp-deck-library.js`, `tcgp-deck-workspace.js` — separate Pocket paths.

## Synergy rules and regression obligations
Historical design source: `source/docs/CLASSIC_DECK_BUILDER_ANCHOR_REWORK.md` (archived as active plan; retain acceptance criteria, not obsolete schedule). Choose coherent anchor and complete evolution/partner dependencies before generic support. Distinguish actual Pokémon type from attack cost and Zone type. Filter narrow effects before scoring. Search/recovery is not acceleration; model source, destination, recipient, amount, timing and activation costs. A discard engine needs supply and a realistic outlet, not just a recovery card. Re-evaluate after roster changes. Reserve dependencies transactionally; never add unrelated narrow support as filler. Random varies coherent packages; Competitive prioritizes setup, redundancy, payoff, mobility and efficiency. Theme applies to the whole engine, not just anchor; self-poison and opponent-poison differ.

## Explicit cases
| Case | Required automatic behavior |
|---|---|
| Water Lily | Usable Water demand and recipient |
| Sada | Ancient recipient plus realistic discard route |
| Melony | Exact Pokémon V recipient and matching resource route |
| Dark Patch / Aqua Patch / Metal Saucer | Actual matching Pokémon type and discard engine |
| Grant / Bea / Switch Raft / Cheren’s Care / Clemont’s Quick Wit / N’s Resolve | Fighting / Fighting / Water / Colorless / Lightning / Dragon Pokémon respectively; Zone type alone insufficient (master rules v1188) |
| Magikarp & Wailord-GX | Compatible acceleration for expensive attacks |
| Wigglytuff | Real usable Special Energy for payoff; preserve explicit focus warning when unavailable |
| Meowstic / Chill Teaser Toy; Mesprit / Uxie / Azelf | Exact named dependency packages |
| SNAP99 Deep Sleep Snorlax | Owned legal immediate sleep recovery; preserve explicit draft |
| V-UNION | Four exact matching pieces, at least six independently payable Basic attackers and discard support; no mixed quartet or scope relaxation (master v1118, v1186) |
| Late-Prize-gated attacker | Compatible early attacker required |
| Full Flame | Burn source synergy; consult matching existing regression before edits |
| Mewtwo Constellation | [REPORTED] user requested two different Stadiums; verify current implementation before asserting enforcement |

## Restricted roster incident
[REPORTED] EX-era builder returned Remoraid/Octillery and Snorunt/Glalie singleton lines plus 26 Trainers. Two opening Basics and no redundancy are inadequate for general competitive generation.
[CURRENT in ll installer notes] reserve compatible Pokémon before Trainer filler; target 10 Pokémon/5 opening Basics, reject below 8/4. Exclude explicit focus/theme/rarity/basic-only and opponent builds. Do not turn this into manual legality.
[REPORTED lm] older fixture with four Pikachu and three Raichu failed despite fourth Raichu available; recovery fixed it while retaining sparse-roster rejection. User subsequently won Expert EX Cup 4/4 on lm. [CURRENT lm follow-up] The supplied lm source contains restrictedRosterPolicy, restrictedRosterIssue and pre-filler roster reservation, including capped-Basic family deepening to eight Pokémon without exceeding parent counts. The restricted-roster regression suite passed in the final baseline review. This verifies the recovery fixture, not all owned pools. Do not infer strength across all collections from one cup.

## Verification and maintenance
Use exact card IDs, owned quantities, format, requested types, seed, style and returned diagnostics in reproduction. Test positive and negative dependencies, sparse and rich inventory, retained drafts, alternate prints, manual legality, CPU and player scope, Energy feasibility and complete evolution packages. Run targeted tests plus full Node suite before APK build. Record skipped tests separately. Measure actual turn-to-attack and battle outcomes, not only legal deck counts. Keep performance changes separate from ranking changes; v1160 index document records parity and limited timing evidence, not Android performance proof. Update this handbook and relevant master rules when policy changes. Do not mark catalogue-wide synergy verified from keyword metadata or a small fixture set.
