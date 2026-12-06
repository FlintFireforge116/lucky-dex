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
