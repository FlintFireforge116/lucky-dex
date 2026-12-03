# Destined Rivals Stage 10 candidate — 0.69.883

Baseline: Stage 9 commit 1c0fd40194be119745c17f37f618105bbd28e0ba or a manifest-verified corrective descendant still at version 0.69.882 with 157 prints. Upstream pinned SV10 source blob 750a1fa00f22e3df5633c470b24191ec3369b3c0. Adds 21 prints (14 unique cards, 7 alternate arts); target 178/244, 66 unregistered.

Reuse ledger:
- Shaymin / Flower Curtain and Misty's Magikarp / So Submerged use existing attack damage/effect prevention pathways (the same distinction as Storehouse Hideaway, with a non-Rule-Box restriction for Flower Curtain). No protection from non-attack effects; no Ability protection when suppressed.
- Spidops Rocket Rush uses fieldCountDamage; Charging Up uses the existing finite discard recovery helper and typed choice, never the fresh Energy Zone. Its optional activation is once per turn.
- Dondozo ex uses damageFromDamage and the existing sv6Superpower optional recoil choice, parameterized with default legacy values unchanged. Medicham uses equalEnergyCount.
- Steven's Carbink uses existing nonStacking team modifier and benchOnly Ability; Granite Cave uses shared both-side modifier. Arven's Greedent uses evolved/fromHandOnly and named discard search.
- Energy Recycler and Sacred Ash reuse the Ordinary Rod selection path, with new per-effect limits and a Pokemon-only branch. The Recycler-specific path preserves physical Energy identity and recovers ledger units to the draw deck (not fresh Zone); older Ordinary Rod behavior retained.
- Ariana uses drawToHandSize and optionalCondition (Stage 8 lesson). Factory checks current-turn named Supporter history, not merely any Supporter use. Rocket Great Ball uses coinFlip + filtered searchChosen; Proton uses optional basic Rocket search and existing Classic first-turn Supporter policy (which already allows first-turn Supporters).
- All seven alternate prints share effect definitions with their base print while preserving exact print metadata. Tests cover both acting sides, targeting, conditional legality, recovery limits, copy identity and negative cases. No tournament or UI redesign here.

Validation: candidate installer runs targeted outcomes before the cumulative suite, strict smoke and isolated CI-style catalogue regeneration/tactics audit. It verifies source/manifest/version and restores edited baseline files on a preparation failure. ZIP and source syntax checks are not a claim that full runtime tests have passed; local complete repository unavailable to author. Stage 9 APK success is not assumed.
