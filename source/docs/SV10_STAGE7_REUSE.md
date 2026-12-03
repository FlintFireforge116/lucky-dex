# Destined Rivals stage 7 candidate — 0.69.880
Baseline: verified 879 GitHub commit d5362aab2e1cbe6a823b3e83ffa1bc3fa861f471, run 47096732624 succeeded. Pinned upstream blob 750a1fa00f22e3df5633c470b24191ec3369b3c0. This batch adds 14 prints, targeting 128/244, with 116 remaining unregistered. Local complete checkout unavailable; candidate installer verifies actual source, tests, strict smoke, and manifest on user's checkout before commit. No APK claimed.

Reuse ledger:
- Ethan's Quilava (33) reuses Gabite's once-per-turn searchChosen with exact named Trainer filter. Typhlosion (34,190) reuses discardCountDamage (e.g. Roaring Moon sv5-109) with exact named Supporter; counts all distinct physical prints, not just the base ID.
- Blaziken (42,192) reuses N's Darmanitan sv9-27's discardEnergyCard + benchDamage sequence, with printed two-card discard, 120 main and 120 Bench. Test targets non-Tera high-HP Pokemon (stage 6 exposed the Tera fixture pitfall).
- Skarmory (141) composes heal and next-own-turn lock. Steven's Skarmory (142) reuses Greninja ex sv6-106's multiTargetDamage, two distinct targets, active matchup only.
- Ethan's Adventure (165,221,236) reuses searchChosen with optional up-to-three mixed filter. Shared finite Zone helper now recognises explicit Basic Energy branches of an anyOf filter; arbitrary-card searches still cannot manufacture Energy. Existing search coin remains. Verify physical and finite Zone paths.
- Petrel (176,226), Transceiver (178), TM Machine (181) reuse searchChosen with Trainer, named Rocket Supporter, named Technical Machine Tool filters respectively. Distinct print art and identity; shared mapping for alternates.
- Top-deck Energy adaptation: Kyurem VMAX and Rhyperior, see CLASSIC_TOP_DECK_ENERGY_RULE.txt. Replace four obsolete historical assertions with deterministic approved outcomes; adjust Rhyperior preview/CPU estimate. No independent catalogue or gameplay completion claim for other candidates; read-only sweep lists them.
- Existing Snap and older basic Energy search checks preserved. All new tests run for both sides. Strict smoke and manifest reseal required. No tournament implementation or UI redesign.
