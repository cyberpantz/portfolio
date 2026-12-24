#!/usr/bin/env sh
# Runs the real function with Claude's endpoint stubbed, so it costs nothing.
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$DIR/../../../.."
npx esbuild netlify/functions/halcyon.ts --bundle --format=esm --platform=node \
  --external:@anthropic-ai/sdk --external:zod --outfile="$DIR/.bundle.mjs" --log-level=warning
node "$DIR/place.test.mjs"
node "$DIR/topics.test.mjs"
rm -f "$DIR"/.bundle.*
# A crash is not a pass: absence of this line is the signal.
echo
echo "HALCYON SUITE PASSED"
