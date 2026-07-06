#!/usr/bin/env bash
#
# scan-project.sh — wrapper read-only para varredura estrutural.
# Delega para sdd-enhance/scripts/scan-project.sh (fonte única).
#
# Uso:
#   bash scan-project.sh [caminho-raiz] [--max-depth N]

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENHANCE_SCAN="$SCRIPT_DIR/../../sdd-enhance/scripts/scan-project.sh"

if [[ ! -x "$ENHANCE_SCAN" ]] && [[ ! -f "$ENHANCE_SCAN" ]]; then
  echo "Script sdd-enhance não encontrado: $ENHANCE_SCAN" >&2
  exit 1
fi

exec bash "$ENHANCE_SCAN" "$@"
