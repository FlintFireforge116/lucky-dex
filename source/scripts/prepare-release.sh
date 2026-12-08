#!/bin/sh
# Fast, read-only verification of a previously tested packaged release.
set -eu
cd "$(dirname "$0")/.."
python3 -B scripts/check-release-parity.py
exec python3 -B scripts/release_manifest.py "$@"
