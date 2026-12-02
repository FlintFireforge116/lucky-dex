# SNAP99 Stage 5

16 of 101 planned cards are battle enabled. New: Kangaskhan, Electrode and Pester Ball. No release version or artwork changes.

- Furious Tantrum: Food/Pester grant one +50, Flute independently subtracts 50, current turn only.
- Parental Ignorance: shared effect-switch handler and identified direct swap branches respect the functioning Ability; normal retreat and promotion remain legal. Other historical card-specific interactions have not been exhaustively tested.
- Pester Ball: choose an opposing Active's physical Basic or Special Energy, discard it using existing mechanics, then opponent chooses replacement. Provisional design decision: resolve as much as possible, including switching when no Energy is attached; switching prevention does not prevent the separate Energy discard.
- Unstable Charge: capture both eligible sources before normal successful Food/Pester resolution, then resolve queued Ability damage after Item choices, before ordinary KO resolution. Original Electrode takes recoil even on Bench; current opposing Active takes the blast. Reuses ordinary ability damage and protection handler. Suppressed sources do not queue. No trigger from Flute or Fluffruit. Special Trainer interception interactions (e.g. Chaos Gym) are not exhaustively validated.
- Zubat remains gated; no-devolution instruction preserved.
- Stage 4 gate test now checks Kakuna rather than Electrode, which is enabled in Stage 5.

Verification: 110/110 Snap tests and 41/41 selected existing tests passed (retreat-search, defensive-switch, classic-battle-stability, pocket-switching). No full APK build or exhaustive CPU/card-pool test.
