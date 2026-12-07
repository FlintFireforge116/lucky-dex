# Temporary Energy conversion — stage 2 (0.69.1094)

Extends the staged Porygon2 Energy Converter infrastructure in 1093. The generic moveEnergy operation now selects by the effective Basic type and carries the conversion record to the destination while updating the original type ledger. The generic discardEnergy operation and shared guarded Basic discard helper use original types for the discard ledger; consuming a converted unit invalidates its record without losing the source's once-per-turn usage. Shared status cancellation invalidates the target while preserving the usage record. Temporary records are considered across both boards. No additional Basic Energy is created. Special Energy stays on its existing path.

Porygon2 remains gated: discardEnergyCard, direct legacy typed effects and movement, return-to-hand, retreat/payment paths, UI and overlapping/suppression edge cases are still outstanding. The two other Neo Revelation Powers are unchanged. No exact global backlog assertion is added. New tests cover generic move, typed removal, unconverted removal, status cancellation after moving, all-Basic discard and reattachment after removal on both battle sides.

This cumulative patch includes all 1093 patch members and the restored 1091 regression file and notes so it may be applied over the successful 1092 hotfix or over 1093.

Validation: 130 targeted regression tests completed successfully (including 10 new tests). Shared version and Gradle structural checks passed. The full preparation command exceeded the execution limit after 139 reported passing tests and did not complete; full regression and APK validation remain pending. The manifest records file integrity, not full preparation success.
