#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
sh scripts/prepare-sv7.sh
node scripts/check-classic-effects.cjs app/src/main/assets/tcg-classic-surging-sparks.js
node --test tests/v07753-surging-sparks.test.cjs tests/v07754-surging-sparks-stage2.test.cjs tests/v07755-surging-sparks-stage3.test.cjs tests/v07756-surging-sparks-stage4.test.cjs tests/v07757-surging-sparks-stage5.test.cjs tests/v07758-surging-sparks-stage6.test.cjs tests/v07759-surging-sparks-stage7.test.cjs tests/v07760-surging-sparks-stage8.test.cjs tests/v07761-surging-sparks-stage9.test.cjs tests/v07762-surging-sparks-stage10.test.cjs tests/v07763-surging-sparks-stage11.test.cjs tests/v07764-surging-sparks-stage12.test.cjs tests/v07765-surging-sparks-stage13.test.cjs tests/v07766-surging-sparks-stage14.test.cjs tests/v07767-surging-sparks-stage15.test.cjs tests/v07768-surging-sparks-stage16.test.cjs tests/v07769-surging-sparks-stage17.test.cjs tests/v07770-surging-sparks-stage18.test.cjs tests/v07771-surging-sparks-stage19.test.cjs tests/v07206-holon-phantoms-audit.test.cjs tests/v07333-classic-deck-quality.test.cjs
node scripts/audit-classic-set.cjs --set sv8 --no-cpu --strict-smoke --no-write

node --test tests/v07772-anchor-deck-builder.test.cjs tests/v069135-synergy-builders.test.cjs tests/v06966-tcg-classic-deck-builder.test.cjs tests/v07557-adaptive-trainers.test.cjs tests/v069136-optimizer-sandbox.test.cjs tests/v069137-optimizer-freeze.test.cjs tests/v07214-classic-prizes-and-synergy.test.cjs

node --test tests/v07773-resource-engine-builder.test.cjs

node --test tests/v07774-discard-engine-builder.test.cjs

node --test tests/v07775-dependency-builder.test.cjs

node --test tests/v07776-trainer-resource-builder.test.cjs

node --test tests/v07777-complementary-status-builder.test.cjs

node --test tests/v07778-defensive-builder.test.cjs

node --test tests/v07779-spread-builder.test.cjs

node --test tests/v07780-energy-denial-builder.test.cjs

node --test tests/v07781-exhaustion-builder.test.cjs

node --test tests/v07782-attack-copy-builder.test.cjs

node --test tests/v07783-metadata-audit.test.cjs

node --test tests/v07784-trainer-targets.test.cjs

node --test tests/v07785-trainer-recovery.test.cjs

node --test tests/v07786-board-compatibility.test.cjs

node --test tests/v07787-team-support.test.cjs

node --test tests/v07788-mobility-builder.test.cjs

node --test tests/v07789-knockout-builder.test.cjs

node --test tests/v07790-selection-explanations.test.cjs

node --test tests/v07791-generated-deck-audit.test.cjs

node --test tests/v07792-special-energy-builder.test.cjs

node --test tests/v07793-core-recovery.test.cjs

node --test tests/v07794-trainer-setup.test.cjs

node --test tests/v07795-deck-battle-audit.test.cjs

node --test tests/v07796-opening-board.test.cjs

node --test tests/v07797-opening-parent.test.cjs

node --test tests/v07798-setup-attack-ai.test.cjs

node --test tests/v07799-opponent-deck-difficulty.test.cjs

node --test tests/v07800-attachment-ai.test.cjs

node --test tests/v07801-acceleration-ai.test.cjs

node --test tests/v07802-tier-battles.test.cjs

node --test tests/v07803-expanded-tier-battles.test.cjs

node --test tests/v07804-roster-strength.test.cjs

node --test tests/v07805-synergy-prize-roster.test.cjs

node --test tests/v07806-lower-tier-roster.test.cjs

node --test tests/v07807-intermediate-replay.test.cjs

node --test tests/v07808-tactical-sequence.test.cjs

node --test tests/v07809-recovery-ko.test.cjs

node --test tests/v07810-retreat-search.test.cjs

node --test tests/v07811-defensive-switch.test.cjs

node --test tests/v07812-heldout-tier-audit.test.cjs tests/v07813-opening-readiness.test.cjs tests/v07814-readiness-battles.test.cjs tests/v07815-expert-opening.test.cjs tests/v07816-expert-opening-battles.test.cjs tests/v07817-selection-metadata.test.cjs tests/v07818-modifier-metadata.test.cjs tests/v07819-conditional-modifier.test.cjs tests/v07820-tradeoff-metadata.test.cjs tests/v07821-preservation-metadata.test.cjs tests/v07822-preservation-reprints.test.cjs tests/v07823-opponent-tier-eligibility.test.cjs tests/v07824-opponent-start-guard.test.cjs tests/v07825-board-recovery.test.cjs tests/v07826-specialised-partnerships.test.cjs tests/v07827-stadium-board-compatibility.test.cjs
node --test tests/v06970-classic-competitive-synergy.test.cjs tests/v07203-optional-partners-energy-art.test.cjs tests/v07786-board-compatibility.test.cjs

node --test tests/v07828-pocket-attachment-parity.test.cjs tests/v07829-pocket-opponent-tiers.test.cjs tests/v07830-pocket-shared-tactics.test.cjs tests/v07831-pocket-acceleration.test.cjs tests/v07832-pocket-sequencing.test.cjs tests/v07833-classic-ordinary-tiers.test.cjs tests/v07834-card-corrections.test.cjs tests/v07834-pocket-switching.test.cjs tests/v07835-pocket-search.test.cjs tests/v07836-pocket-anchor-construction.test.cjs tests/v07837-pocket-conditional-synergy.test.cjs tests/v07838-pocket-heldout-audit.test.cjs tests/v07839-pocket-tier-refinement.test.cjs tests/v06935-tcgp-zone-effects.test.cjs tests/v06947-tcgp-choice-engine.test.cjs tests/v069129-dream-garden-ledian.test.cjs tests/v06920-tcgp-battle-solo-ai.test.cjs

# Required player type coverage, generated Energy plan, Prismatic Evolutions stages 2 and 3.
node --test tests/v07841-classic-types-energy.test.cjs tests/v07168-classic-energy-cohesion.test.cjs tests/v07840-prismatic-evolutions.test.cjs tests/v07841-prismatic-evolutions-stage2.test.cjs tests/v07842-prismatic-evolutions-stage3.test.cjs tests/v07843-prismatic-evolutions-stage4.test.cjs tests/v07844-prismatic-evolutions-stage5.test.cjs
node scripts/audit-classic-set.cjs --set sv8pt5 --no-cpu --strict-smoke --no-write
