#!/usr/bin/env bash
# Copy the two standalone sources until the plans subpath is published on npm.
set -eu
dest="$(dirname "$0")/../web/src/components/tiers"
src="${1:-$HOME/code/lilyco-ui}/web/src/components"
mkdir -p "$dest"
for file in PlanTierCard.tsx plans.css; do
  test -s "$src/$file"
  cp "$src/$file" "$dest/$file"
done
