# v0.69.1045 — Expert Fire deck generation hotfix

CI run 47706691706, job 146262737948, failed at `:app:auditClassicTacticsForApk`, `tests/v07815-expert-opening.test.cjs`. Initial anchor `sv3pt5-6` and alternative `sv3pt5-199` returned identical 93.11 strength and 39.55 prize-adjusted pressure, below the historical 43.48 baseline.

## Correction
- Keep the initial pool and all acceptance, pressure, legality and user-filter rules unchanged. Only broad unrestricted Expert pressure rescue gains a comparison pool holding out the latest mixed-only Black Star promo collection, recreating the pre-completion comparison scope as a subset of the requested pool.
- Diversify further rescue candidates by named anchor across artwork IDs. Normal generation keeps existing print-level variety; exclusions are only core selection preferences, not bans on support cards or user-selected decks. Existing print-level retry remains available if the more diverse trials do not meet the soft pressure target.
- Add two focused tests and include the complete Expert opening suite in the full preparation script. No promo mechanics or printed IDs changed.

## Validation
- Packaged-source Expert suite: 12/12 passed. The original failing live case also passed locally before the change, so the CI failure itself has not been reproduced exactly.
- Combined Expert opening, deck-quality, SV stage 3 and modern McDonald’s tests: 60/60 passed.
- In an isolated copy, 55/66 historical generators ran successfully plus Legends Awakened and Stormfront. The exact live Expert Fire test passed against that partially regenerated catalogue. Eleven generators could not finish locally because of unavailable remote inputs or the bounded regeneration timeout. No generated assets from that experiment are included.
- Full CI/APK and complete historical regeneration remain unverified; no test threshold or build gate was removed.

## Second CI failure and recovery gate

Run 47711959620, job 146279490792, failed at the same Expert Fire test, with exactly the same diagnostics. The prior rescue-search adjustment did not fix CI. The last green build is 0.69.1044 (run 47705729224).

Restore the 1044 automatic broad, unrestricted Expert construction pool and its comparison-set policy while the 23 newly integrated SVP prints are reviewed. The 23 prints remain fully battle-enabled and deck-eligible. Player deck generation, manual decks, restricted CPU pools, themed/rarity-filtered CPU requests, and Beginner/Intermediate/Advanced CPU pools retain the complete collection. No acceptance or legality threshold changes, no card rules removed. The gate is limited to unrestricted full-catalogue Expert requests, including all comparison/retry builds for those requests.

Local exact comparison: the 19,622 card definitions present in 1044 match the filtered 1045 definitions byte-for-byte as serialized JSON. The seeded Fire 257 build yields the same 30 cards, energy plan and full roster comparison as 1044 in the packaged catalogue. The complete Expert opening suite and SVP stage 3 suite passed together (34/34). The prior failure cannot be claimed reproduced on the packaged data.

A new diagnostic `python3 scripts/check-generated-expert.py` runs all 68 catalogue-generation tasks in the recorded CI order in an isolated temporary repository copy, then the unchanged Expert opening suite. It needs Python, Node and network access for canonical inputs absent from the checkout, but no Android SDK or Gradle. A missing input or failed generator is an explicit failure, not a passing partial replay. No generated files overwrite the working tree. Run this before another APK build, and retain the review gate until the fully generated catalogue passes.
