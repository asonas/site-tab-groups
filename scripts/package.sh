#!/bin/sh
# Runs the tests, then builds the store ZIPs for Chrome and Firefox into dist/.
set -eu
cd "$(dirname "$0")/.."

node --test lib.test.mjs >/dev/null
node scripts/build.mjs "$@"
