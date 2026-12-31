#!/bin/sh
# Build the static export for GitHub Pages and push it to the gh-pages branch.
# Pages serves that branch at https://weishendev.github.io/zenso/ (project site,
# so the build needs basePath=/zenso). Requires SSH access to the repository.
set -e
cd "$(dirname "$0")/.."

repo=$(git remote get-url origin)
name=$(git config user.name)
email=$(git config user.email)
sha=$(git rev-parse --short HEAD)

pnpm build:pages

rm -rf .pages-deploy
cp -R out .pages-deploy
# Without .nojekyll, Pages would skip the _next/ directory (leading underscore).
touch .pages-deploy/.nojekyll

cd .pages-deploy
git init -q -b gh-pages
git add -A
git -c user.name="$name" -c user.email="$email" commit -q -m "deploy: $sha $(date -u +%Y-%m-%dT%H:%M:%SZ)"
git push -f "$repo" HEAD:gh-pages
cd ..
rm -rf .pages-deploy

echo "Deployed -> https://weishendev.github.io/zenso/"
