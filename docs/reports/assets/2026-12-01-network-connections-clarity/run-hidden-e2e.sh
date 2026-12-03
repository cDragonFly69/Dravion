#!/bin/sh
set -eu

repo="$(cd "$(dirname "$0")/../../../.." && pwd)"
fixture="$repo/tests/e2e/network-scope-repro.spec.ts"
run_output=/private/tmp/tavro-network-scope-e2e

if [ -e "$fixture" ]; then
  printf '%s\n' "Refusing to overwrite $fixture" >&2
  exit 1
fi

cleanup() {
  rm -f "$fixture"
  rm -rf "$run_output"
}
trap cleanup EXIT HUP INT TERM

cp "$repo/docs/reports/assets/2026-12-01-network-connections-clarity/network-scope-repro.spec.ts.txt" "$fixture"
cd "$repo"
export PATH="$repo/.dravion/orca-toolchain/node_modules/.bin:$PATH"
export TAVRO_BACKGROUND_LAUNCH=1
timeout 300 pnpm exec electron-vite build --mode e2e
SKIP_BUILD=1 timeout 900 pnpm exec playwright test \
  --config tests/playwright.config.ts \
  --project=electron-headless \
  tests/e2e/network-scope-repro.spec.ts \
  --workers=1 \
  --output="$run_output"
