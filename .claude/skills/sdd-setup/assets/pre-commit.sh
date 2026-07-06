#!/usr/bin/env bash
#
# pre-commit.sh — hook determinístico executado antes de cada commit.
#
# Sem IA. Adapte os comandos ao gerenciador de pacotes e à stack reais do projeto.
# Enquanto os comandos não forem preenchidos, o hook é seguro: avisa e libera o
# commit (exit 0). Depois de adaptado, qualquer falha deve interromper o commit
# (exit 1), garantindo que o código só avance quando lint e tipos passam.
#
# Registre o hook em um mecanismo do projeto (git core.hooksPath, husky/lefthook,
# pre-commit ou .cursor/hooks.json). Criar o arquivo não o ativa sozinho.

set -euo pipefail

# Defina como "true" após adaptar os comandos abaixo, para passar a bloquear commits.
readonly ENFORCE=false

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

# Exemplos por stack (descomente/adapte os que se aplicam):
#   run_step "Lint"       pnpm lint
#   run_step "Tipos"      pnpm tsc --noEmit
#   run_step "Lint"       ruff check .
#   run_step "Tipos"      mypy .
#   run_step "Lint"       composer lint
#   run_step "Tipos"      vendor/bin/phpstan analyse

echo "✓ Hook concluído — commit liberado"
exit 0
