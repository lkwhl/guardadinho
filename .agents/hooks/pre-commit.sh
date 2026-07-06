#!/usr/bin/env bash
#
# pre-commit.sh — hook determinístico executado antes de cada commit.
#
# Sem IA. Bloqueia o commit se lint ou type-check falharem (ENFORCE=true).
# Registrado via git nativo em .git/hooks/pre-commit.

set -euo pipefail

readonly ENFORCE=true

run_step() {
  local label="$1"; shift
  echo "→ ${label}..."
  if [[ "$ENFORCE" != true ]]; then
    echo "  (pulado: hook em modo seguro — defina ENFORCE=true após adaptar os comandos)"
    return 0
  fi
  if ! "$@"; then
    echo "✗ ${label} falhou"
    exit 1
  fi
}

run_step "Lint" npm run lint
run_step "Tipos" npm run typecheck

echo "✓ Hook concluído — commit liberado"
exit 0
