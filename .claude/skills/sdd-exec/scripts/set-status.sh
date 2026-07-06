#!/usr/bin/env bash
#
# set-status.sh — atualiza o campo Status de uma spec de feature em .spec/specs/.
#
# Uso:
#   bash set-status.sh "<ref>" "<status>"
#
# Exemplos:
#   bash set-status.sh "001-issue-example.md" "Em andamento"
#   bash set-status.sh "001-issue-example"    "Concluída"
#   bash set-status.sh "001"                  "Bloqueada"
#
# <ref> aceita: nome do arquivo (com ou sem .md) ou apenas o número (ex.: 001).
# Status permitidos: Rascunho | Em andamento | Concluída | Bloqueada
# Também atualiza "Atualizada em" com a data atual, se a linha existir.
# Idempotente: não cria specs, não renumera, não toca em outro conteúdo.
# Escrita atômica via arquivo temporário. Compatível com macOS (bash 3.2) e Linux.

set -euo pipefail

readonly SPEC_DIR=".spec/specs"
readonly VALID_STATUSES=("Rascunho" "Em andamento" "Concluída" "Bloqueada")

err() { printf '✗ %s\n' "$1" >&2; }

ref="${1:-}"
new_status="${2:-}"

if [[ -z "$ref" || -z "$new_status" ]]; then
  err "Uso: set-status.sh \"<ref>\" \"<status>\""
  err "Status válidos: ${VALID_STATUSES[*]}"
  exit 1
fi

# Valida o status contra a lista permitida.
status_ok=false
for s in "${VALID_STATUSES[@]}"; do
  if [[ "$s" == "$new_status" ]]; then
    status_ok=true
    break
  fi
done
if [[ "$status_ok" != true ]]; then
  err "Status inválido: '$new_status'. Use um de: ${VALID_STATUSES[*]}"
  exit 1
fi

if [[ ! -d "$SPEC_DIR" ]]; then
  err "${SPEC_DIR}/ não encontrado. Rode na raiz do projeto (skill sdd-setup cria a estrutura)."
  exit 1
fi

# Resolve a referência para um único arquivo.
target=""
if [[ -f "${SPEC_DIR}/${ref}" ]]; then
  target="${SPEC_DIR}/${ref}"
elif [[ -f "${SPEC_DIR}/${ref}.md" ]]; then
  target="${SPEC_DIR}/${ref}.md"
else
  matches=()
  for f in "${SPEC_DIR}/${ref}"*.md; do
    [[ -e "$f" ]] && matches+=("$f")
  done
  count="${#matches[@]}"
  if (( count == 1 )); then
    target="${matches[0]}"
  elif (( count == 0 )); then
    err "Nenhuma spec encontrada para '${ref}' em ${SPEC_DIR}/."
    exit 1
  else
    err "Referência ambígua '${ref}'. Candidatos:"
    for f in "${matches[@]}"; do printf '   - %s\n' "$f" >&2; done
    err "Refine a referência (ex.: inclua o slug ou o nome completo do arquivo)."
    exit 1
  fi
fi

# Garante que existe a linha de Status no formato de tabela esperado.
if ! grep -qE '^\| Status \|' "$target"; then
  err "Linha '| Status |' não encontrada em ${target} (formato de tabela esperado)."
  exit 1
fi

date_today="$(date +%Y-%m-%d)"

# Atualiza o valor de Status e, se existir, o de "Atualizada em". A segunda
# substituição é inócua quando a linha não está presente.
tmp="$(mktemp)"
trap 'rm -f "$tmp"' EXIT
sed -E \
  -e "s/^(\| Status \|)[^|]*\|/\1 ${new_status} |/" \
  -e "s/^(\| Atualizada em \|)[^|]*\|/\1 ${date_today} |/" \
  "$target" > "$tmp"
mv "$tmp" "$target"
trap - EXIT

printf '✓ Status atualizado: %s → %s (em %s)\n' "$target" "$new_status" "$date_today"
