#!/bin/sh
# Build the site and publish it to GitHub Pages.
# The Pages repo holds build output only; this repo holds the source.
#   npm run deploy
set -eu
PAGES_REPO="${PAGES_REPO:-KH95314/ai-percentile}"
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"
npm test
npm run build
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
gh repo clone "$PAGES_REPO" "$work/pages" -- -q
cd "$work/pages"
git rm -rq . 2>/dev/null || true
cp -R "$root/dist/." .
touch .nojekyll
git add -A
if git diff --cached --quiet; then
  echo "Nothing changed: the published site already matches this build."
  exit 0
fi
git commit -q -m "Publish $(git -C "$root" rev-parse --short HEAD)"
git push -q
echo "Pushed to $PAGES_REPO. GitHub Pages updates in about a minute."
