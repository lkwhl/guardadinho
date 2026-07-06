#!/usr/bin/env bash
#
# new-spec.sh — cria uma nova spec de feature numerada em .spec/specs/.
#
# Uso:
#   bash new-spec.sh "<slug-kebab-case>"
#
# Exemplo:
#   bash new-spec.sh "google-agenda-oauth"
#   → .spec/specs/001-google-agenda-oauth.md
#
# Numeração sequencial automática (001, 002, ...). NUNCA sobrescreve.
# O título e o conteúdo são preenchidos pelo agente depois.
# Compatível com macOS (bash 3.2) e Linux.

set -euo pipefail

readonly SPEC_ROOT=".spec"
readonly SPEC_DIR="${SPEC_ROOT}/specs"

# Resolve o caminho do template relativo a este script.
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly TEMPLATE="${SCRIPT_DIR}/../assets/spec.template.md"

slug="${1:-}"

if [[ -z "$slug" ]]; then
  echo "✗ Uso: new-spec.sh \"<slug-kebab-case>\"" >&2
  exit 1
fi

# Valida o slug (apenas minúsculas, números e hífens).
if [[ ! "$slug" =~ ^[a-z0-9]+(-[a-z0-9]+)*$ ]]; then
  echo "✗ Slug inválido: '$slug'. Use kebab-case (ex.: google-agenda-oauth)." >&2
  exit 1
fi

if [[ ! -d "$SPEC_ROOT" ]]; then
  echo "✗ ${SPEC_ROOT}/ não encontrado. Rode a skill sdd-setup antes." >&2
  exit 1
fi

mkdir -p "$SPEC_DIR"

# Descobre o maior número já usado e incrementa.
last=0
for file in "$SPEC_DIR"/[0-9][0-9][0-9]-*.md; do
  [[ -e "$file" ]] || continue
  num="$(basename "$file" | cut -d'-' -f1)"
  num=$((10#$num))
  (( num > last )) && last=$num
done
next="$(printf '%03d' $((last + 1)))"

out="${SPEC_DIR}/${next}-${slug}.md"
if [[ -e "$out" ]]; then
  echo "✗ Já existe: $out" >&2
  exit 1
fi

date_today="$(date +%Y-%m-%d)"

# Substitui apenas tokens seguros (ASCII). O título (__TITLE__) é preenchido
# pelo agente ao redigir o conteúdo, evitando problemas de escaping no shell.
if [[ -f "$TEMPLATE" ]]; then
  sed -e "s/__ID__/${next}/g" \
      -e "s/__SLUG__/${slug}/g" \
      -e "s/__DATE__/${date_today}/g" \
      "$TEMPLATE" > "$out"
else
  echo "# Spec ${next} — __TITLE__" > "$out"
  echo "(template não encontrado em ${TEMPLATE}; preencher manualmente)" >> "$out"
fi

echo "✓ Spec criada: $out"
echo "→ Preencha o título (__TITLE__) e as seções a partir do contexto do projeto."
