# Classic audit 02 — Board capacity and Prizes

Static inspection of supplied source snapshot. No gameplay changes. Current implementation is not necessarily approved design. Source paths below are relative to source/app/src/main/assets unless stated otherwise.

## Board capacity

| Card / rule | Current implementation | Evidence |
|---|---|---|
| Default | 3 Bench, 1 Active | tcgp-battle-core.js:295–305 |
| Narrow Gym gym1-124 | 2 both sides (explicit conversion from printed 4); return evolution stack and physical attachments to hand; generated Energy to discard ledger | core:3989,4038–4080 |
| Sky Field xy6-89 | 8 both sides; persistent base 5 after departure; owner-selected discard, not KO | core:3955–4036 |
| Area Zero Underdepths sv7-131 / sv7-174 / sv8pt5-94 | 5 for side with Tera in play, or 8 if Eternal Zone active; live eligibility | core:3959–3995 |
| Florio Dam SNAPFLORIO-108 | 5 both sides | core:3990 |
| Dust Field sv3-123 / sv3-213 / sv4pt5-218 | opposing Active Glimmora ex with unsuppressed Ability restricts Bench to 2, despite catalogue text saying 3 | core:3975–3995 |
| Roadblock sm2-66 / sma-SV20 | opposing unsuppressed Sudowoodo caps Bench at 4; normally no reduction from 3 | core:3976–3995 |
| Collapsed Stadium swsh9-137 / swsh11-215 | cap 4, not expansion | core:3961–3995 |
| Parallel City xy8-145 | selected side cap 3 before Ditto and other modifiers | core:3960–3995 |
| Ditto hgss4-17 | opposing unsuppressed Ditto raises cap to at least 4 except Narrow Gym and Sky Field; other restrictions still apply | core:3991–3995 |
| Eternatus VMAX swsh3-117 / swsh3-192 / swsh45sv-SV122 | 8 when unsuppressed and all own in-play Pokémon effectively Darkness; persistent base 5 after loss | core:182–196,3979–3995 |
| Giant Stump ex12-75 | separate overflow discard handler; exact cap requires additional effect-path audit | core:4042–4080 |

### Conflicts and follow-up tests
- Dust Field: current code 2 overrides historical master rules line 6567 (3). Record as implemented conversion; align displayed rules after approval.
- Area Zero: catalogue noop is not proof of missing functionality; core has dedicated handling. Verify both sides, Tera removal, Stadium suppression and simultaneous Eternal Zone.
- Narrow Gym return directly pushes cards into hand; test overflow above eight, identity and attachment handling. Do not assert a bug without execution.
- Test Sky Field to Narrow Gym, Ditto plus Parallel City, Dust Field plus expanded Bench, loss of Eternal Zone and overflow during pending Prize/promotion choices. Compare actual discard vs return destination and confirm no KO rewards.
- Unown H HEAL uses Active plus three Bench when cap below four; JOIN also uses whole board below four (core:2338–2344; master rules line 2079). Keep named letters intact. Expanded Bench changes eligible positions.
- Ancient Wisdom retains all six named Regis; default board cannot hold them; expanded Bench can (master rules line 6367). Do not dilute condition.

## Prize and victory rules
- Five physical Prizes set aside from draw deck; separate from hand, discard and draw deck. core:295–296,312–314; master rules 516–524.
- Base prize value: LEGEND 2; explicit prizeCards/prizeValue clamped to 1–3; otherwise TAG TEAM/VMAX 3, VSTAR/GX/V/ex 2, others 1. tcg-classic-battle-data.js:2589–2595. Explicit values take priority except LEGEND.
- KO modifiers can increase or decrease the award; actual award capped by remaining opposing Prize positions minus pending claims. core:3918–3920. Physical claim occurs before victory evaluation.
- Win target is 5 plus side-specific sm11ExtraPrizes. No opposing Pokémon also wins; simultaneous qualifying wins draw. core:3932–3943. Pocket points are a separate path.
- Historical five-Bench/four-point proposal remains unresolved (master rules 1225). Do not redesign silently.
- Test zero/one remaining Prize, multiple pending claims, extra-Prize requirements, no-Prize KO, simultaneous KO, face-up Prize visibility, and Prize movement into/out of deck. Audit each modifier independently; this pass does not establish its correctness.

## Catalogue review queue
The accompanying JSON is a lexical candidate inventory, not a list of bugs. Text is runtime catalogue text, not independently verified printed wording. Trainer coverage depends on exported fields. Manual review must classify each effect as compatible, indirectly adapted, explicitly converted, gated, or unresolved; add source and bilateral tests. No automatic rewrites.

Scanned 20,203 card records; 4,832 candidate entries (overlapping tags: {'bench': 4295, 'prize': 569, 'alternate-win': 9}).
