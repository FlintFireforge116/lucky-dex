#!/bin/sh
# Scoped development playtest preparation; existing APK gates remain intact.
set -eu
cd "$(dirname "$0")/.."
python3 -B scripts/release_version.py
python3 -B scripts/check-gradle-source.py
python3 -B tests/test_release_manifest.py
node --test --test-concurrency=2 tests/snap99-*.test.cjs tests/release-metadata-consistency.test.cjs tests/v069120-classic-battle-stability.test.cjs tests/v07872-destined-rivals-stage1.test.cjs tests/v07873-destined-rivals-stage2.test.cjs tests/v07874-destined-rivals-stage3.test.cjs tests/v07875-destined-rivals-stage4.test.cjs tests/v07876-destined-rivals-stage5.test.cjs tests/v07879-destined-rivals-stage6.test.cjs tests/v07880-destined-rivals-stage7.test.cjs tests/v07881-destined-rivals-stage8.test.cjs tests/v07882-destined-rivals-stage9.test.cjs tests/v07883-destined-rivals-stage10.test.cjs tests/v07884-destined-rivals-stage11.test.cjs tests/v07885-destined-rivals-stage12.test.cjs tests/v07886-destined-rivals-stage13.test.cjs tests/v07887-destined-rivals-stage14.test.cjs tests/v07888-destined-rivals-complete.test.cjs tests/v07405-basic-energy-search-completeness-audit.test.cjs
