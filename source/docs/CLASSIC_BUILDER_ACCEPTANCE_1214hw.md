# 1214hw — Final host acceptance and device checklist

Baseline: supplied 1214hs source plus applied HT, HU and HV installers, with no unverified live scoring or gameplay changes. Fresh generation seeds 523 and 719. Three CPU collection scopes: vintage Grass (six sets), modern Psychic (four sets), and Water across the CPU's configured catalogue. All 24 decks passed full deck, ownership/pool, type, Energy and tier eligibility audits. All six Beginner decks were Basic-only; none of the other eighteen were Basic-only. These are observations, not a hard rule for restricted pools. All six Beginner decks contained six Basic Pokémon; the other slots were Trainers/Special Energy. 107 focused regressions, 30 release parity contracts and copy-generator parity passed. Numeric Android version unchanged.

## Matched deck-strength check

Same synchronous Intermediate tactical policy on both sides, two seeds per scope, four mirrored seat/start fixtures per pair. Expert 19 wins, Beginner 4 wins, 1 unresolved (vintage seed 523, player/player, engine 100-turn limit; 346 actions, no exception). Vintage 4–3 plus one unresolved, modern 8–0, full 7–1. No other engine errors or unresolved results. Report the capped game separately rather than accepting the engine's tiebreak as a normal victory. These are six correlated deck pairs, not a statistical guarantee or an adjacent-tier tactical benchmark. Do not tune against this one vintage fixture or declare the CPU perfect.

## Player comparison and diversity

Eight actual four-candidate optimizer comparisons on full eligible inventory (Water/Colorless, Random/Competitive, both seeds): 8/8 legal selected decks, 32/32 legal candidates, 32 distinct plans within their comparisons, no partial comparisons or 12-second overruns. The recorded host p50 (nearest rank) was 3942ms; min 2663ms, max 4921ms. CPU roster generation max 8277ms (full Expert seed 523), restricted roster generation max 372ms. These are Node/Linux host timings; not Android WebView measurements. Same-type pairs shared an average of 18.33% of named card slots for Random and 68.33% for Competitive; both modes produced eight distinct selected decks overall, with the two Competitive Water decks sharing a Palafin ex anchor and the two Colorless decks sharing Illumina Bouffalant V. Very small sample; repeated strong competitive cores are not by themselves defects. No scoring changes.

## Device acceptance (pending)

1. Install the HW APK after the CI build, verify HW appears on the title/footer and main screen. The old HV HTML labels and JS suffix disagreed; this patch synchronizes all three. No Android numeric version bump.
2. In Classic deck builder, generate Random and Competitive Water and Colorless decks twice each (same collection and filters). Record time from Generate tap to usable deck, anchor, Energy zone and whether Cancel returns cleanly. Check the selected deck is legal and can be saved/reopened. Test Lab avoids needing every card owned; use owned mode separately for collection restrictions.
3. Generate opponents at Beginner, Intermediate, Advanced and Expert with the same type/set filters, then enter battle. Check displayed deck difficulty and CPU tactics match the chosen tier. Confirm Beginner does not include forbidden multi-Prize Pokémon; a legal restricted fallback is allowed.
4. Try a vintage-only and modern-only pool, a tight owned collection and a mixed Fairy/Psychic or Darkness/Fighting deck. Record impossible filters as a rejection, not a silent out-of-filter build.
5. Play several actual matches and note stalls, illegal actions, sluggish UI and unhelpful Trainer loops; include exact card/print or seed if visible. Repeated long matches in vintage warrant a focused replay, not a global scoring penalty.

Optional repeatable device CPU proxy from repository root in Termux (new output filename each run):
`node source/scripts/audit-classic-builder-acceptance.cjs --comparisons-only --out=hw-phone-comparisons.json`
Full roster + battle + comparison report: `node source/scripts/audit-classic-builder-acceptance.cjs --out=hw-phone-full.json`.
The full runner exits nonzero if any battle is unresolved, even when the report is written. The known 100-turn fixture is retained intentionally. Termux timings include neither WebView rendering nor touch responsiveness; actual app testing is still required. No claim of remote CI or installed APK verification. Freeze speculative builder feature work; address reproducible gameplay issues as maintenance.
