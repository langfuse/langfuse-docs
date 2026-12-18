#!/usr/bin/env bash

set -euo pipefail

# Builds that skip `prebuild` (e.g. a bare `next build`), `pnpm dev`, and
# `pnpm test:mcp` import the synced skills, so make sure the file exists.
if [[ -f "scripts/sync-langfuse-skills.mjs" ]]; then
  node scripts/sync-langfuse-skills.mjs --optional
fi

if [[ ! -f "scripts/agents/sync-agent-shims.mjs" || ! -f ".agents/config.json" ]]; then
  echo "Skipping agent shim sync: shared agent files are not present in this install context."
  exit 0
fi

pnpm run agents:sync
pnpm run agents:check
