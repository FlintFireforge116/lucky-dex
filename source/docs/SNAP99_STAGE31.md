# SNAP99 Stage 31 — shared Cubone Tree recovery choices

95/103 battle-enabled; all 63 main Pokémon enabled. Both Cubone Tree prints and Evaluation remain gated. Master notebook and pending-design register unchanged.

- Reuse shared candidate enumeration, physical Special Energy identification and selected recovery in the generic post-damage all-Energy discard prompt. Identical Basic Grass units collapse to one option; same-name Special Energy cards get distinct numbered labels.
- Voluntary fossil/Egg removal can pause for selection before any removal or Prize handling. The existing removal and promotion sequence is shared with the automatic path. Lost Zone and existing automatic return destinations are excluded from this prompt.
- Light Vaporeon's Wash Away and Super Energy Removal 2 now pause for the same choice, storing the selected Pokémon UID and prior coin outcome rather than rerolling. Heal and discard finish only once; all removed Energy still counts as discarded for the payment.
- Ordinary single own-turn KO recovery can pause after prevention and pre-removal reactions, before KO accounting and Prize awards. The selected card remains attached until the normal discard step. The choice is serializable; the normal KO continuation handles Prize, promotion and turn advancement.
- Tests cover both orientations and both normal/cosmic Sign variants, Basic versus physical Rainbow recovery for four distinct discard paths, same-name Energy identity, saved pending KO choice, spent allowance and Lost Zone exclusions (22 new cases).
- Scope: guarded, opposing-attack-triggered, alternate-zone/rescue and simultaneous multi-KO paths retain earlier handler order. Pre-damage and retreat payments, multi-target recovery selection and remaining direct historical paths still require audit. No new production enablement, no Evaluation changes, no full APK/CI or mobile validation. CPU uses the ordinary option-selection pipeline; dedicated recovery strategy not tested.
