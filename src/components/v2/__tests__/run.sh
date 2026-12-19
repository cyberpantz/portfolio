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
${ESBUILD:-npx esbuild} "$DIR/render.test.tsx" --bundle --platform=node --format=cjs \
  --jsx=automatic --target=node20 --loader:.css=empty --loader:.jpg=empty --loader:.png=empty \
  --outfile="$DIR/.render.bundle.cjs" --log-level=warning
node "$DIR/.render.bundle.cjs" || { rm -f "$DIR/.render.bundle.cjs"; exit 1; }
rm -f "$DIR/.render.bundle.cjs"
# A crash is not a pass: absence of this line is the signal.
echo
echo "PROJECTS SUITE PASSED"
