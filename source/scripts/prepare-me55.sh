#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
sh scripts/prepare-me5.sh
sh scripts/prepare-me55-complete.sh
