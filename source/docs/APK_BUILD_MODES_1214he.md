# 1214he APK validation modes

`full` is the Gradle default and the GitHub Actions manual Run workflow default. It keeps every previous audit plus the expanded Ball Drop suite. Pushes also use full for unknown changes, a failed/missing/in-progress predecessor, non-ancestor diffs, or CI API failures.

`ball-drop` is selected only for narrowly scoped changes after the exact previous SHA has a successful run of this workflow. Shared application and index files are compared outside the release suffix and Ball Drop markup. The initial migration is allowed only from the verified 1214hd commit. Future infrastructure changes trigger full. The explicit Gradle allowlist defers selected historical audit actions using `onlyIf`; all dependency edges, catalogue generators, preflight contracts, materialization and APK packaging remain. Potentially source-writing test groups were excluded from deferral (the large CPU suite writes only temporary fixtures in its identified write sites). Full builds run the deferred suites again. The original artifact name and signing configuration remain unchanged. The workflow summary records the chosen mode.

Manual full build: Actions → Build Lucky Dex APK → Run workflow. Local full: `gradle --no-daemon :app:assembleDebug`. Local scoped development: `gradle --no-daemon :app:assembleDebug -PluckyDexAuditMode=ball-drop` (only for Ball Drop edits after a verified base).

No scheduled workflow was added; full builds are available manually and triggered automatically for broader changes. Actual CI duration must be measured on GitHub. The separate Chromium rendering regression is still separate from the dependency-free Node gate.
