# LuckyDex v0.69.877 — SNAP99 playtest candidate

Android versionCode 7877; application ID and permanent signing configuration unchanged. This is a cumulative source-only patch over uploaded v0.69.876, including Stage 1–36, the Stage 36 repair and Stage 25 Evaluation CPU code. It can overlay the already-tested Stage 36 installation. No release APK is supplied.

## Testing in the app
Use TCG Test Lab → Classic TCG → Build Deck. Under Filter cards or Auto build, select Pokémon Snap → Pokémon Island (N64 Snap). Select the same expansion under CPU deck filters for Snap-only battles. The sandbox provides the 98 enabled prints without collection ownership or rewards. Existing collection/shop/booster systems are unchanged; final art is not supplied. Five incomplete designs remain gated. The set is a development catalogue, not a completed booster release.

## Release-only changes
Register SNAP99 in Classic catalogue set metadata, deck-builder set scope, shared UI set picker and CPU set scope. Existing expansion indices are preserved by appending the new ID. Persist up to 512 distinct expansion selections instead of silently truncating at 100; there are 123 current selections. Add seven integration regressions covering catalogue/picker, two deck builder modes, three CPU levels and persistence. Add the 37 Snap test programs to Gradle preBuild without replacing existing audits. Synchronize Android, title/header, boot and all 38 existing release contracts.

## Verified scope
`sh scripts/prepare-snap99.sh` completed: 1,344 JavaScript tests passed (1,057 Snap and 287 selected existing tests), zero failures/skips; 12 Python release-manifest tests passed; version and structural Gradle checks passed. The playtest manifest covers this package, the prior manifest scope and all standard required source patterns. The much larger historical `prepare-sv10.sh` chain was not rerun; existing Gradle/CI gates are unchanged and the actual APK build, installed-device UI and CPU timing are unverified. The fast verifier only checks hashes/version, not gameplay. Source verification cannot guarantee CI success.

## Install and build
From repository root, unzip the cumulative source-relative ZIP to `source`, then run `sh source/scripts/prepare-release.sh`. Review `git status --short`; commit `source` and push main to trigger the existing APK workflow. Do not delete existing user data or reinstall earlier stages. Download the APK artifact from the successful Actions run and install over the existing LuckyDex app using its unchanged permanent signer.

Known playtesting limitations: historical Cubone Tree nested choices, Evaluation unsupported simulations/unknown rarity rollback, provisional score policy and missing original art. Fix observed issues rather than holding back completed designs.
