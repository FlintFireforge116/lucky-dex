#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
sh scripts/prepare-sv9.sh
node scripts/check-classic-effects.cjs app/src/main/assets/tcg-classic-destined-rivals.js
node --test tests/v07872-destined-rivals-stage1.test.cjs tests/v07873-destined-rivals-stage2.test.cjs tests/v07874-destined-rivals-stage3.test.cjs tests/v07875-destined-rivals-stage4.test.cjs tests/v07876-destined-rivals-stage5.test.cjs tests/v07879-destined-rivals-stage6.test.cjs tests/v07880-destined-rivals-stage7.test.cjs tests/v07881-destined-rivals-stage8.test.cjs tests/v07882-destined-rivals-stage9.test.cjs tests/v07883-destined-rivals-stage10.test.cjs tests/v07884-destined-rivals-stage11.test.cjs tests/v07885-destined-rivals-stage12.test.cjs tests/v07886-destined-rivals-stage13.test.cjs tests/v07887-destined-rivals-stage14.test.cjs tests/v07888-destined-rivals-complete.test.cjs
node scripts/audit-classic-set.cjs --set sv10 --no-cpu --strict-smoke --no-write
