#!/bin/sh
# Focused release validation: live observation bridge, planning sandbox and opt-in Beginner.
set -eu
cd "$(dirname "$0")/.."
python3 -B scripts/release_version.py
python3 -B scripts/check-gradle-source.py
python3 -B scripts/check-release-parity.py
node --test --test-concurrency=2 tests/v08120-cpu-planning-foundation.test.cjs tests/v08121-cpu-reveal-knowledge.test.cjs tests/v08122-cpu-live-knowledge.test.cjs tests/v08123-cpu-hypothetical-sampling.test.cjs tests/v08124-cpu-public-priors-evaluation.test.cjs tests/v08125-cpu-current-turn-search.test.cjs tests/v08126-cpu-uncertain-search.test.cjs tests/v08127-cpu-shadow-mode.test.cjs tests/v08128-cpu-live-beginner.test.cjs tests/v08129-cpu-two-turn-search.test.cjs tests/v08130-cpu-three-turn-search.test.cjs tests/v08131-cpu-expert-search.test.cjs tests/v08132-cpu-search-performance.test.cjs tests/v08133-cpu-adaptive-search.test.cjs tests/v08134-cpu-stadium-coverage.test.cjs tests/v08135-cpu-timed-effects.test.cjs tests/v08136-cpu-attack-history.test.cjs tests/v08137-cpu-departed-and-delayed.test.cjs tests/v08138-cpu-live-tiers.test.cjs tests/v08139-cpu-matched-benchmark.test.cjs tests/v08140-cpu-expert-replanning.test.cjs tests/v08141-cpu-search-efficiency.test.cjs tests/v08142-cpu-incremental-search.test.cjs tests/v08143-cpu-reserved-search.test.cjs tests/v08144-cpu-tactical-priority.test.cjs tests/v08119-energy-ui-and-cpu-safety.test.cjs tests/v07594-crown-zenith.test.cjs tests/v08116-wigglytuff-fairy-transfer.test.cjs tests/v08117-featured-dependencies.test.cjs tests/v08118-v-union-builder.test.cjs tests/v07938-mcdonalds-early.test.cjs tests/v08115-stadium-and-crunch.test.cjs
node --test --test-concurrency=2 tests/v07464-unbroken-bonds-outcomes.test.cjs tests/v07888-destined-rivals-complete.test.cjs
