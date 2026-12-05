# LuckyDex 0.69.1002 — BREAK deck completion recovery

GitHub Actions #1319 failed at auditSupremeVictorsForApk, specifically pl3-50 Arcanine in the exhaustive focused/CPU deck test. The exact failure was reproduced locally. BREAK was treated as mandatory in both global and era-aware evolution-parent indexes. BREAK is now an optional upgrade, like LV.X; selecting it still requires a complete legal evolution chain. Ordinary Stage 2 checks are unchanged. The new six-case regression is wired into the failing Gradle audit.

Cumulative package includes v0.69.999–1001 on top of v0.69.998 or later; no cards were removed or newly integrated in this recovery release. Full remote APK compilation remains unverified.

The first recovery regression also exposed a random Joltik/Galvantula ex core exceeding the default two-type Energy Zone. An early guard now rejects such a core and uses bounded automatic deck recovery instead of silently truncating the Energy plan. Tested with Stellar Crown seed 24.
