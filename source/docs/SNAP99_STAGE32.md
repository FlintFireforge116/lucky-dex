# SNAP99 Stage 32 — consolidated Cubone Tree continuations

Requires the exact Stage 31 source baseline. No catalogue activation or release/version bump. 95/103 battle-enabled cards; all 63 original Snap species remain enabled. Professor Oak's Evaluation and both Cubone Tree prints remain development-gated. Master design notebook unchanged.

## Changes
- Shared retreat payment continuation: recover one eligible paid Grass-providing Energy before completing the already-declared retreat. Preserve existing coin checks, ordinary Energy returns, exact payment, and switch effects. No replay of the declaration.
- Shared bulk discard choice across a single Pokémon or multiple Pokémon: Basic Grass units are interchangeable; individual Special Energy retains its physical UID and source. Apply this to selected older attacks, healing effects, and Max Potion variants. Preserve SM2 Max Potion's native Recycle Energy return and Basic Energy ledger shape.
- Exact pre-damage payment escrow for Malevolent Fire, Dragon Rush, Final Blowup, and Blast Burn. Paid attachments are removed immediately; eligible recovery cards are held until the choice. Preserve already-resolved attack result, coin outcomes and selected damage target. Serializable continuation; no attack replay.
- Narrow ordinary same-owner multi-KO continuation (e.g. Meta Voltage). Preflight excludes guarded KOs, alternate destinations, interfering attachments and other triggers; reserve the chosen source across the group, then use ordinary KO, Prize and promotion logic.
- Further shared discard helper integrations in selected historical attacks and Trainers, without modifying movement, Lost Zone or hand/deck discards.

## Verification and boundaries
60 new tests exercise both battle sides, regular/cosmic fixtures, physical Special Energy, exact costs, save/restore, no Stadium/spent allowance, and multiple sources. Historical failures in Lady Outing, Energy Search, delta evolution deck construction, and React Energy deck construction were reproduced against Stage 31. This is not a full historical engine audit or an APK build.

Not yet complete: sequential modern selectable payments spanning multiple different Energy cards, other bespoke pre-damage and bulk discard routes, guarded or mixed-owner simultaneous KO effects and alternate rescue destinations. Do not enable the Stadiums solely on the basis of this pass. Evaluation unchanged. Actual mobile UI, full CI and APK unverified.
