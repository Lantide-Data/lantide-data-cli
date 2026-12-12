#!/usr/bin/env bash
set -euo pipefail
root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
if ! command -v node >/dev/null; then
  printf '%s\n' '{"status":"error","code":"CLI_NODE_REQUIRED","message":"Install Node.js 24 or newer."}'
  exit 1
fi
if command -v cygpath >/dev/null; then
  export LANTIDE_CLI_BASH_CWD="$(cygpath -aw .)"
  if [[ -n ${LANTIDE_CLI_HOME:-} ]]; then export LANTIDE_CLI_HOME="$(cygpath -aw "$LANTIDE_CLI_HOME")"; fi
  if [[ -n ${LANTIDE_CLI_LOCAL_CONNECTION_FILE:-} ]]; then export LANTIDE_CLI_LOCAL_CONNECTION_FILE="$(cygpath -aw "$LANTIDE_CLI_LOCAL_CONNECTION_FILE")"; fi
  root=$(cygpath -aw "$root")
  export MSYS2_ARG_CONV_EXCL='*'
fi
exec node "$root/cli.mjs" "$@"
