# 0.69.728 build repair

GitHub run 46203407589 stopped in auditSM1ForApk, specifically v07333-classic-deck-quality.test.cjs: the early deck-quality gate tried to generate a standalone Shrouded Fable deck while its mixed-only restriction was active. The regression now tests the mixed-only policy, validates legal mixed player/CPU decks and includes standalone generation when the set is complete. No card effects were disabled. This cumulative patch accepts v0.69.726 or v0.69.727 and retains all 55 registered Shrouded Fable prints.

A focused release-author preflight is provided in scripts/check-recent-classic-release.sh. The actual Gradle build now also includes the late Twilight Masquerade and Shrouded Fable regression suites. Android compilation remains unverified locally.
