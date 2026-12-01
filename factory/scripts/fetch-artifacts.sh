#!/usr/bin/env bash
# Downloads the pinned EN 16931 / Peppol BIS validation artifacts (SHA-256 verified)
# and compiles them to SaxonJS SEF. See artifacts/artifacts.lock.json.
set -euo pipefail
cd "$(dirname "$0")/../.."
exec node --import tsx factory/scripts/fetch-artifacts.ts "$@"
