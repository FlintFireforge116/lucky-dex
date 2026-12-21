# Pack opening and collection handbook 01
Baseline: supplied lucky-dex-main-1.zip (pre-lm); not a certification of current HEAD. Documentation only. Source references below are relative to repository root under source/app/src/main/assets unless otherwise noted. Existing code wins over this descriptive snapshot; discrepancies must be investigated, not silently reconciled.

## Product policy
Canonical resolver: pack-policy-v0343.js. Product kind, purchase eligibility, count, price, slot descriptors and rate family are separate fields. Unknown physical products fail closed. Explicit catalogue series takes precedence over date fallback. Standard profiles:

| Profile | Cards | Coins |
|---|---:|---:|
| wotc_11 | 11 | 650 |
| ecard_ex_9 | 9 | 550 |
| dp_bw_xy_10 | 10 | 600 |
| sm_swsh_10 | 10 | 600 |
| sv_10 | 10 | 600 |
| pocket_standard_5 | 5 | 450 |
| pocket_deluxe_4 | 4 | 450 |
| snap99_booster_10 | 10 | 600 |
| lental_booster_10 | 10 | 650 |

Special products can override standard profiles. Fixed half-decks, subsets and flexible non-booster products are not normal purchasable boosters. WOTC standard slots: seven Common, three Uncommon, one Rare-or-higher. e-card/EX: five Common, two Uncommon, reverse slot and Rare-or-higher. Preserve slot-specific eligibility and parallel-repeat permissions. Trainer Gallery parent weight .12, Galarian Gallery .18, Hidden/Shining Fates vault .14 in parentSubset policy; these are replacement weights, not universal per-pack probabilities. Physical jackpot secret share 1/6 is conditional on a secret target and eligible jackpot pool, not overall pull odds. Consult targetClassesFor and validatePack for exact rules.

## Acquisition and identity
card-acquisition-v0246.js: achievement_reward takes precedence over promo_vault, otherwise booster. Ancient Mew, qualifying Victory Medal and explicit achievement flags are achievement cards. Dedicated promos and one-off products are excluded from normal booster catalogue; Miscellaneous is achievement-only for promo/trade catalogue eligibility. Keep exact print IDs and source namespaces; never merge by name alone. Trade ownedEntry first checks exact ID; SNAP99 does not use fuzzy fallback; other cards may use unique normalized name/number/set/source matching. Preserve this distinction from battle identity and avoid changing historical IDs without migration tests. Rarity classification belongs to card-rarity-v0253.js, not acquisition classification. Preserve raw printed rarity and canonical classification separately.

## Special packs and tickets
 god-pack-v0291.js: natural God Pack denominator 1000, production force flag false. High pool floor depends on available maximum tier; modern ceiling >=5 gets two ceiling attempts, vintage single-tier pool fills all slots at ceiling. special-pack-tickets-v1214io.js: natural Lucky roll <1/500 only after God roll fails; Lental excluded in flags. Rare Ticket is all Rare or higher, distinct from natural Lucky single-slot uplift. Epic Ticket is God Pack entitlement. Both zero coin cost and require eligible purchasable booster; Lental excluded. Physical Rare excludes special-flexible, celebration-all-holo and products lacking rare-or-higher slot. Distinct eligible prints preferred before repeats. Rare normally fills standard Rares and guarantees a higher hit when available. SNAP99 special ticket requires ten cards, one ceiling hit for Rare or two for Epic, remaining standard Rares, sufficient distinct pool; otherwise no plan. Do not silently downgrade a guaranteed entitlement. Ordinary tickets are separate currency (see economy handbook). Verify spending, save rollback and cancellation paths before changing pack flow.

## Trading and collection
trade-v0163.js: hourly local market refresh; achievement rewards excluded; promo trade class separate; Pocket exact trade classes supported. Discovered sets inferred from eligible owned cards for older saves. Legacy boards retained for compatibility but not live market authority. Preserve exact quantities, deck reservations and transaction atomicity; verify actual enforcement before claiming it is complete. pack-flow-v0165.js owns promo purchase and pack flow; collection-browser-v0280.js owns browser presentation. Sealed pack acquisition, opening, settlement and reveal are separate stages: proposed regression invariant is exactly-once grant, no loss on cancellation/reload, no duplicate settlement.

## Mastery and cabinet
collection-mastery-v1214je.js: eligible non-Lental sets via dust eligibility; 75% and 100% thresholds rounded up; Dust max(1,min(100,floor(total/4))) and max(1,min(200,floor(total/2))) respectively. Cabinet collection-cabinet-v1214ji.js derives permanent trophies from claim receipts, not current ownership. Snapshot asserts 152 sets, 10 eras, 25 rarity groups, 1025 species; these are snapshot constraints, not live catalogue totals. Era trophies 25/75/100%; rarity 50/100%; species full mastery for species with >=5 prints; dex milestones 25/100/250/500/750/1000. Cabinet ticket awards: Rare at 10 full sets, 750 dex, 3 full rarity groups; Epic at 50 full sets or all ten eras at 75%. Cabinet claim validates balance and rolls back on failed persistence.

## Construction plan (proposed, not implemented)
1. Generate per-product machine-readable manifest from resolver and catalogue, including slot weights, eligible print IDs, subsets, exceptions and prices. Audit every product rather than infer from release era.
2. Seeded collation tests: slot count, allowed pools, promo exclusion, conditional jackpot rates, rare/epic quality, sparse pools, duplicate rules, SNAP99/Lental and Pocket exceptions. Measure distributions with confidence intervals; distinguish conditional from unconditional odds.
3. Audit acquisition paths (booster, sealed rewards, promo vault, achievement, trade, Dust) and prove every intended collectible is obtainable. Track unreachable prints and duplicate IDs without automatically changing them.
4. Verify transactions under save failure, repeated taps, cancellation and migration. Protect saved decks and locked tournament copies from destructive exchanges.
5. Redesign pack and binder presentation around physical card identity, set art, clear odds and meaningful reveals. Preserve fast bulk opening and accessibility; avoid changing reward math during visual redesign.
6. Refresh mastery snapshots deliberately when adding sets/species, preserve historical receipts and test old saves. Compare new-card yield and useful deck acquisition with economy handbook.

## Open verification
Full per-set slot/rate export, all promo exceptions, exact trade matching and reservation enforcement, sealed pack persistence, multi-pack discounts and latest lm source remain unverified. Indexed files are navigation references, not a completed audit. No runtime tests executed. Update this handbook alongside future gameplay changes.
