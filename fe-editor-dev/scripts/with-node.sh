#!/bin/sh
# Run a command on the project's pinned Node version inside git hooks.
#
# Git hooks inherit the shell's default Node (often v18 via the system/login
# shell), but pnpm 11 + Vitest require Node >= 22.13. Without this shim a hook
# either fails outright or — worse — pnpm exits 0 without running, so the hook
# silently passes. We load nvm and `nvm use` (reads .nvmrc), then exec the args.
#
# Usage: sh scripts/with-node.sh pnpm test
set -e

export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
# shellcheck source=/dev/null
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"
nvm use >/dev/null 2>&1 || true

exec "$@"
