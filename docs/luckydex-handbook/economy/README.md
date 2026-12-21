# Economy and progression handbook — 01

Baseline: supplied lucky-dex-main-1.zip (pre-lm). Source paths below are relative to repository root. This is documentation, not a balance patch. Historical audits are evidence of prior checks, not fresh test results.

## Wallet and progression contracts

| Mechanic | Source-backed rule |
|---|---|
| Trainer rank | min(50, 1 + floor(XP / 400)); distinct from Pokémon levels |
| Rank rewards | 150 coins per newly crossed unclaimed rank; ordinary ticket every fifth rank |
| Daily board | Three date-seeded tasks drawn from rank-eligible pool; all three required; once per day: 300 coins, ordinary ticket, 125 XP |
| Ordinary pack | Classic policy determines price (600 fallback); Pocket 450 fallback; special products vary |
| Dust conversion | 100 Dust for one ordinary ticket |
| Ordinary salvage | tiers 0–6: 1, 2, 3, 6, 12, 24, 50 Dust; protected achievement cards excluded; promo policy may override |
| Rare ticket | All Rare or better; eligible booster products only |
| Epic ticket | God Pack profile; eligible booster products only; never silently degrade |
| Natural Lucky Pack | 1/500 conditional on no God Pack and non-Lental product, per flags helper |

Sources: `source/app/src/main/assets/app-v0167.js` (rankForXp, addTrainerXp, dailyTaskIdsFor, claimDaily, exchangeDust, dustForTier), `pack-policy-v0343.js`, `special-pack-tickets-v1214io.js` in same directory. Special tickets are separate entitlements, not ordinary ticket conversion targets. Preserve natural event probabilities when modifying ticket collation.

## Exact-print Dust redemption

| Rarity class | Dust |
|---|---:|
| common | 15 |
| uncommon | 30 |
| rare | 60 |
| double-rare | 120 |
| ultra / illustration | 250 |
| special-illustration | 500 |
| historic-chase / secret | 1000 |

Source: `dust-card-redemption-v1214im.js`. Only eligible booster prints with valid identity, image and rarity; no fixed products, achievement rewards or promos. Ambiguous legacy ownership fails closed. Duplicate salvage reserves the maximum copies required by any one saved deck (not sum across decks), plus active locked Cup rosters in the same reservation calculation. Keep at least one and respect user keep setting (1–99). Revalidate batch against live ownership, values and reserves before mutation. Source: `dust-exchange-core.js`. Trading audit 1214is reported minimum redemption/salvage ratio 15 for eligible local metadata; this is not proof of absence of multi-system exploits.

## Collection and achievement rewards

Verified set milestones at 25%, 50%, 100% award 250, 500, 1000 coins respectively; completion also grants one ordinary ticket. Use ceil of verified distinct print denominator, not saved card totals. Legacy receipts prevent duplicate awards. Commit awards with originating acquisition transaction. Source: `verified-set-rewards-v1214jk.js`. Historical test expects 152 sets, 23,214 prints, 266,000 coins and 152 tickets across all three milestones. This is a snapshot, not the current live catalogue ceiling. Species mastery audit test separately expects 40,500 coins, 28,867 Dust, 3 rare tickets, 2 epic tickets, 7 ordinary tickets; do not confuse these with repeatable earnings or set milestones.

Special-ticket achievement definitions: 250 packs (rare), 1000 packs (epic), 100,000 arcade coins (rare), 500,000 arcade coins (epic). Stable claim IDs prevent repeat rewards. Cosmetics use durable evidence, not reconstructed event history; see preserved cosmetics contract. Other achievements and reward sources are indexed but not individually verified here.

## Proposed balancing and construction plan (not implemented)

1. Build a transaction ledger by source and sink, distinguishing coins, Dust, ordinary/rare/epic tickets, sealed packs, direct cards and XP. Do not treat all rewards as cash equivalents without reporting assumptions.
2. Measure fresh, intermediate and rank-50 saves; report median and percentile earnings per active minute, failed runs, first clears and repeat clears separately. Compare Arcade and Cups using actual product prices; 600-coin pack is a reference, not universal.
3. Measure duplicate rate, useful new prints, playable deck acquisition and time to targeted redemption. Avoid forcing one activity or punishing collection completion.
4. Review rank-cap progression and daily variety before adding new rewards. Preserve existing earned balances, claims, cosmetics and unlocked content. Any new post-cap system requires approval.
5. Test exploit paths: replay/reload, stale quotes, failed saves, concurrent claims, ticket consumption, trade/salvage/redemption cycles, protected deck copies, locked Cup rosters, alias collisions and catalogue migrations. Require atomic settlement for new transactions; audit legacy paths rather than assume they are atomic.
6. Publish before/after simulated and human results; no payout changes without explicit approval. Update handbook and tests together.

## Open verification

Latest lm source not inspected. Full achievement register, all pack product prices, daily task pool, trade offer valuation, promo salvage exceptions, and every reward settlement path need individual audit. See source-index.json and preserved historical reports. No gameplay changes or test execution in this patch.
