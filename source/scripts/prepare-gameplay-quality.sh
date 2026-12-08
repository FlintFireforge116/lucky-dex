#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
python3 -B scripts/check-release-parity.py
sh scripts/prepare-crystal-guardians-recovery.sh
python3 -B scripts/build-sm4.py
node --test --test-concurrency=2 tests/v07419-crimson-invasion-integration.test.cjs tests/v0742*-crimson-invasion*.test.cjs tests/v0790[7-9]-ascended-heroes*.test.cjs tests/v0791[0-3]-ascended-heroes*.test.cjs tests/v06973-classic-card-tap-and-energy-ui.test.cjs tests/v07151-card-first-battle-ui.test.cjs tests/v07185-energy-charge-choice-clarity.test.cjs tests/v07208-classic-bench-choices-energy-metadata.test.cjs tests/v08114-gameplay-energy-choices.test.cjs

# Source-only XY8/XY9 placeholders are replaced and checked in Gradle CI.
node --test --test-concurrency=2 tests/v08115-stadium-and-crunch.test.cjs tests/v07380-breakpoint-stage3.test.cjs tests/v07376-breakthrough-complete.test.cjs tests/v07377-breakthrough-audit.test.cjs tests/v07388-fates-collide-complete.test.cjs tests/v0741*-burning-shadows*.test.cjs

# XY1 generated in Android CI; source-only local runs use an Aromatisse fixture.
node --test --test-concurrency=2 tests/v08116-wigglytuff-fairy-transfer.test.cjs tests/v07322-xy-audit.test.cjs tests/v07332-xy-energy-zone-contract.test.cjs

# Featured dependency regression and directly related existing deck audits.
node --test --test-concurrency=3 tests/v08117-featured-dependencies.test.cjs tests/v07792-special-energy-builder.test.cjs tests/v07383-fates-collide-effects.test.cjs tests/v07473-cosmic-eclipse-outcomes.test.cjs tests/v07333-classic-deck-quality.test.cjs tests/v07772-anchor-deck-builder.test.cjs tests/v07791-generated-deck-audit.test.cjs tests/v07201-conditional-energy-deck-synergy.test.cjs

# V-UNION assembly and the CI-discovered Heartfelt Song compatibility regression.
node --test --test-concurrency=2 tests/v08118-v-union-builder.test.cjs tests/v08040-swsh-promos-stage10.test.cjs tests/v08041-swsh-promos-stage11.test.cjs tests/v08042-swsh-promos-stage12.test.cjs tests/v07938-mcdonalds-early.test.cjs

# Phase 1 shared Energy choice and CPU safety, conversion/retreat and Pocket action budget regression.
node --test --test-concurrency=2 tests/v08119-energy-ui-and-cpu-safety.test.cjs tests/v08095-energy-converter-retreat.test.cjs tests/v06933-tcgp-integration.test.cjs tests/v07403-wild-edge-cpu-turn.test.cjs

# CI #1429: queued multi-target choices must progress without a visible board change.
node --test tests/v07594-crown-zenith.test.cjs

# Phase 2 planning sandbox and live observation bridge.
node --test tests/v08120-cpu-planning-foundation.test.cjs tests/v08121-cpu-reveal-knowledge.test.cjs tests/v08122-cpu-live-knowledge.test.cjs tests/v08123-cpu-hypothetical-sampling.test.cjs tests/v08124-cpu-public-priors-evaluation.test.cjs tests/v08125-cpu-current-turn-search.test.cjs tests/v08126-cpu-uncertain-search.test.cjs tests/v08127-cpu-shadow-mode.test.cjs tests/v08128-cpu-live-beginner.test.cjs tests/v08129-cpu-two-turn-search.test.cjs tests/v08130-cpu-three-turn-search.test.cjs tests/v08131-cpu-expert-search.test.cjs tests/v08132-cpu-search-performance.test.cjs tests/v08133-cpu-adaptive-search.test.cjs tests/v08134-cpu-stadium-coverage.test.cjs tests/v08135-cpu-timed-effects.test.cjs tests/v08136-cpu-attack-history.test.cjs tests/v08137-cpu-departed-and-delayed.test.cjs tests/v08138-cpu-live-tiers.test.cjs tests/v08139-cpu-matched-benchmark.test.cjs tests/v08140-cpu-expert-replanning.test.cjs tests/v08141-cpu-search-efficiency.test.cjs tests/v08142-cpu-incremental-search.test.cjs tests/v08143-cpu-reserved-search.test.cjs tests/v08144-cpu-tactical-priority.test.cjs tests/v08145-cpu-resource-risk.test.cjs
