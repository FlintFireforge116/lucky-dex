# Classic audit 04 — evolution and historical mechanics

Status: static source inspection, not new battle testing. Applies to the uploaded lucky-dex-main snapshot. Core references below are line numbers in `source/app/src/main/assets/tcgp-battle-core.js`; master references are in `source/docs/LUCKYDEX_MASTER_RULES.txt`. Preserve later overrides and distinguish documented intent from runtime observations.

## Ordinary evolution and exceptions

Core 508–557, 2055–2062, 5138–5188: a battle-enabled matching Pokémon from hand may evolve an eligible Active or Bench target. First personal turn and same-turn placement/evolution are normally prohibited. Matching uses printed ancestry, with Burmy cloak aliases and explicit evolution-as-name effects. Eternal Zone placement restrictions and independent evolution locks still apply. Evolution retains stack, damage and attachments, clears temporary effects/conditions subject to explicit exceptions, updates timing and triggers evolved-from-hand abilities. It is not a new Basic placement.

| Exception | Runtime scope |
|---|---|
| Adaptive Evolution (xy2-1/2 and generic timing descriptors) | First-turn and same-turn permission; suppression matters. |
| Δ Evolution | Both timing restrictions bypassed by Ancient Trait. |
| Broken Time-Space pl1-104 | Both timing restrictions bypassed, not LV.X. |
| Forest of Giant Plants xy7-74 | Grass Pokémon already in play; both timing restrictions bypassed, not LV.X. |
| Forest of Vitality me1-117/me2pt5-188/me3-109 | Grass parent and Grass evolution; same-turn only, not first turn. |
| Giovanni bonus | Matching Giovanni's family during recorded bonus turn. |
| Fighter Roar | Same-turn permission with qualifying opposing GX/ex/EX Active and unsuppressed ability. |
| Dialga pl1-6 | Opposing Active hand evolution blocked; not Bench or LV.X. |
| θ Max | Heals inherited damage on evolution unless healing blocked; not an Ability. |
| Poison retention | Opposing unsuppressed sv1-127, dp2-36 or sm9-63 preserves Poison. |
| Burn retention | ex12-74 Stadium or opposing unsuppressed dp7-97/dpp-DP31. |
| sm4-99 Stadium | Preserves all conditions during ordinary evolution. |

Rare Candy: master L337 documents real compatible Stage 1 ancestry for EX Emerald and real chosen hand card. Do not generalize this print-specific ruling to every Rare Candy without checking its effect handler. Eevee-GX has an explicit timing/action-lock guard in core; Ascension DNA healing respects healing prevention.

## Historical families

- **Baby:** core 508–557 permits a matching Basic to evolve from a Baby with `babyEvolvesTo`. Do not assume all Baby cards share this path; DP Baby Powers have separate optional from-hand triggers (master L1568–1572). Preserve print-specific protection and coin effects. Standalone Baby cards are allowed in manual decks (master L2026).
- **LV.X:** Active only, exact matching previous level, no stacking on LV.X. Normal timing restrictions apply unless a separately verified exception applies. Not evolution: retains conditions, temporary effects, damage and attachments; triggers levelUp rather than evolved. Inherits immediately preceding level's attacks and Powers, not arbitrary older stages (core 1542, 1660–1665, 5142–5175; master L210–216). Lucario dp2-122/dpp-DP12 has optional Stance on level-up. Builder must retain full prerequisite chain.
- **BREAK:** matching Active or Bench, ordinary timing, no second BREAK. Is evolution and clears conditions subject to shared exceptions. Previous printed attacks/passives retained; Florges BREAK xy8-104 retains Calming Aroma (master L4239–4250). Core 1101 has a previous-stage lookup for BREAK; review weakness/resistance/retreat handling independently.
- **Historical Mega EX:** ends turn on evolution unless matching Spirit Link. Core 5186 onward explicitly excludes modern megaEvolutionEx from this rule. Modern Mega ex uses ordinary timing and three-Prize policy; Basic Mega ex may enter normally (master L7201). Do not merge flags or infer from name alone.
- **VMAX/VSTAR:** core 526 requires matching Pokémon V, not another VMAX/VSTAR. Keep VSTAR Power usage and Prize handling separate from evolution legality; audit those handlers in later pass.
- **LEGEND:** two exact physical halves from hand occupy one empty Bench slot; neither half independently qualifies for this action. Core 2046–2054 and 5042–5049 enumerate ten pairs, including me55c-99/100. Both must be enabled; preserve both UIDs and trigger benched event. Master L2405 and L2453 specify two Prizes for cited HGSS pairs. LEGEND Box is a distinct effect, not ordinary hand assembly. SNAP99 legendCall is a separate opening exception (core 227–229), not a two-half LEGEND rule.
- **V-UNION:** four distinct exact matching physical pieces in own discard, all enabled, empty Bench, no prior use of named group and no same group in play. One logical Pokémon, not an evolution; retains physical refs, records group use and triggers benched-from-discard (core 2037–2045, 5035–5040). Three Prizes and restoration of physical pieces on KO/return documented in master L7467–7472. Mixed Morpeko artwork quartets are not interchangeable. Focused generation reserves exact pieces and independent attackers/discard outlets (L7577, L7699); incomplete manual decks must not be silently completed (L7752).
- **Fossils:** distinguish physical Trainer from in-play Pokémon. EX Power Keepers ex16-84/85/86: no attacks, retreat or conditions, no Prize or KO count, voluntary discard (master L1444–1450). DP2 Armor/Skull Fossil: 50 HP, no retreat, voluntary discard without Prize, damage KO awards normal Prize (L1647). Core 2064–2065 lists voluntary-discard eligibility; do not apply one era's KO rule globally. Restored Pokémon and modern fossil Items require separate effect-level verification.

## Review and regression plan

1. Test both sides for each timing permission and suppression, with independent locks and same-turn re-evolution.
2. Test LV.X vs BREAK inheritance, conditions, attachment identity, trigger type and devolution; include Lucario and Florges fixtures.
3. Test historical Mega with correct/wrong/no Spirit Link, modern Mega ex and Basic Mega ex.
4. Test LEGEND and V-UNION missing/duplicate/mixed pieces, full Bench, exact physical return, Prize awards and CPU legal actions.
5. Test fossil voluntary removal versus damage KO, promotion, condition immunity, deckbuilding ancestry and Restored deployment.
6. Audit card-specific evolution effects, including Rare Candy variants, direct deployment, devolution and named ancestry. Candidate register is a keyword/metadata inventory, not a complete behavioural audit. Ordinary ancestry is already present in the source-audit catalogue; it is not duplicated here.

No gameplay change is authorised by this document. Unverified interactions remain review items, not confirmed bugs or approved conversions.
