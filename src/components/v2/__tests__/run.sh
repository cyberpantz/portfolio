#!/usr/bin/env sh
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$DIR/../../../.."
for t in "$DIR"/*.test.mjs; do
  if [ -e "$t" ]; then node "$t"; fi
done
for t in "$DIR"/*.test.ts; do
  if [ -e "$t" ]; then node --experimental-strip-types "$t"; fi
done
# A crash is not a pass: absence of this line is the signal.
echo
echo "PROJECTS SUITE PASSED"
