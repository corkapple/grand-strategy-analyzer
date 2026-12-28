#!/usr/bin/env bash
# Builds the Mac apps on this Mac, has GitHub build the Windows installers (a Mac cannot), attaches everything to
# the GitHub release for the current version and publishes the in-app update.
# Usage: npm run release:mac [-- --intel] [--no-windows]
#   --intel       also build the Intel Mac app
#   --no-windows  skip the Windows build (Windows apps then get no update for this version)
set -euo pipefail
cd "$(dirname "$0")/.."

VERSION="$(node -p "require('./package.json').version")"
TAG="v$VERSION"
# Updates are signed with a key that lives only on this Mac (see docs/DEVELOPER.md). Without it no update is published.
KEY="${GSA_UPDATER_KEY:-$HOME/.tauri/gsa-updater.key}"
if [[ -f "$KEY" ]]; then
  export TAURI_SIGNING_PRIVATE_KEY="$(cat "$KEY")"
  export TAURI_SIGNING_PRIVATE_KEY_PASSWORD="${TAURI_SIGNING_PRIVATE_KEY_PASSWORD:-}"
else
  echo "WARNING: no update signing key at $KEY: the build will fail, and apps cannot be updated in place." >&2
fi
export VITE_COMMUNITY_URL="${VITE_COMMUNITY_URL:-$(gh variable get COMMUNITY_URL 2>/dev/null || true)}"

INTEL=0
WINDOWS=1
for arg in "$@"; do
  case "$arg" in
    --intel) INTEL=1 ;;
    --no-windows) WINDOWS=0 ;;
    *) echo "unknown option: $arg" >&2; exit 2 ;;
  esac
done

echo "Building Apple Silicon app for $TAG ..."
npm run tauri:build:mac-arm
FILES=(src-tauri/target/aarch64-apple-darwin/release/bundle/dmg/*_"$VERSION"_aarch64.dmg)

if [[ $INTEL == 1 ]]; then
  rustup target add x86_64-apple-darwin
  echo "Building Intel Mac app for $TAG ..."
  npm run tauri:build:mac-intel
  FILES+=(src-tauri/target/x86_64-apple-darwin/release/bundle/dmg/*_"$VERSION"_x64.dmg)
fi

# The release page needs its tag on GitHub; creating it pushes nothing that builds (the workflow is manual).
git rev-parse "$TAG" >/dev/null 2>&1 || git tag "$TAG"
git push -q origin "$TAG" 2>/dev/null || true
gh release view "$TAG" >/dev/null 2>&1 || gh release create "$TAG" --title "Grand Strategy Analyzer $TAG" --generate-notes
gh release upload "$TAG" "${FILES[@]}" --clobber

# Windows installers are built on GitHub from the tag. A failed Windows build must not hold back the Mac update.
FLAGS=(--arm)
[[ $INTEL == 1 ]] && FLAGS+=(--intel)
if [[ $WINDOWS == 1 ]]; then
  echo "Building Windows installers on GitHub ..."
  if RUN_URL="$(gh workflow run build.yml -f tag="$TAG")" && [[ "$RUN_URL" == */runs/* ]] \
    && gh run watch "${RUN_URL##*/}" --exit-status --interval 30 >/dev/null; then
    FLAGS+=(--windows)
  else
    echo "WARNING: the Windows build did not finish (${RUN_URL:-not started}). Publishing the Mac update only." >&2
  fi
fi

# Publish the in-app update (signed packages + manifest) to the public update server.
node scripts/publish-update.mjs "${FLAGS[@]}"
echo "Done: $(gh release view "$TAG" --json url --jq .url)"
