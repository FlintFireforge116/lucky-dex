#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
sh scripts/prepare-me55c-stage1.sh
node --test tests/v07317-plasma-blast-completion.test.cjs tests/v07379-breakpoint-continuation.test.cjs tests/v07345-primal-clash-stage3.test.cjs
