#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
sh scripts/prepare-me55.sh
sh scripts/prepare-me55c-stage1.sh
