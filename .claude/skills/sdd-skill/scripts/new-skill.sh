#!/usr/bin/env bash
#
# new-skill.sh — cria o esqueleto de uma skill de projeto em .agents/skills/.
#
# Uso:
#   bash new-skill.sh "<nome-kebab>" [--tech]
#
# Exemplos:
#   bash new-skill.sh "observabilidade"          # → .agents/skills/observabilidade/SKILL.md
#   bash new-skill.sh "laravel" --tech           # → .agents/skills/tecnologias/laravel/SKILL.md
#
# Opera sobre as skills DO PROJETO (.agents/skills/), nunca sobre skills globais.
# Idempotente: cria apenas o que falta. NUNCA sobrescreve um SKILL.md existente —
# nesse caso falha (exit 3) para sinalizar que o fluxo correto é o de EDIÇÃO.
# O conteúdo (description, corpo) é preenchido pelo agente depois.
# Compatível com macOS (bash 3.2) e Linux.

set -euo pipefail

readonly AGENTS_ROOT=".agents"
readonly SKILLS_DIR="${AGENTS_ROOT}/skills"

# Resolve o caminho do template relativo a este script.
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly TEMPLATE="${SCRIPT_DIR}/../assets/skill.template.md"

err() { printf '✗ %s\n' "$1" >&2; }

name="${1:-}"
kind="dominio"

# Parse de argumentos (nome posicional + flag opcional --tech).
shift || true
while [[ $# -gt 0 ]]; do
  case "$1" in
    --tech) kind="tecnologia" ;;
    *) err "Argumento desconhecido: '$1'"; exit 1 ;;
  esac
  shift
done

if [[ -z "$name" ]]; then
  err "Uso: new-skill.sh \"<nome-kebab>\" [--tech]"
  exit 1
fi

# Valida o nome (kebab-case: minúsculas, números e hífens).
if [[ ! "$name" =~ ^[a-z0-9]+(-[a-z0-9]+)*$ ]]; then
  err "Nome inválido: '$name'. Use kebab-case (ex.: cache-distribuido)."
  exit 1
fi

# Exige estrutura SDD do projeto.
if [[ ! -d "$AGENTS_ROOT" ]]; then
  err "${AGENTS_ROOT}/ não encontrado. Rode na raiz do projeto; use a skill sdd-setup antes."
  exit 1
fi

# Define o diretório-alvo conforme o tipo.
if [[ "$kind" == "tecnologia" ]]; then
  target_dir="${SKILLS_DIR}/tecnologias/${name}"
else
  target_dir="${SKILLS_DIR}/${name}"
fi
target_file="${target_dir}/SKILL.md"

# Nunca sobrescreve uma skill com conteúdo: sinaliza fluxo de edição.
if [[ -f "$target_file" ]]; then
  err "Já existe: ${target_file}. Use o fluxo de EDIÇÃO (não sobrescrever)."
  exit 3
fi

mkdir -p "$target_dir"

# Gera o SKILL.md a partir do template, preenchendo o nome no frontmatter.
if [[ -f "$TEMPLATE" ]]; then
  sed -e "s/__SKILL_NAME__/${name}/g" "$TEMPLATE" > "$target_file"
else
  {
    printf -- '---\nname: %s\ndescription: >-\n  <preencher>\n---\n\n# %s\n' "$name" "$name"
    printf '(template não encontrado em %s; preencher manualmente)\n' "$TEMPLATE"
  } > "$target_file"
fi

printf '✓ Skill criada: %s (%s)\n' "$target_file" "$kind"
printf '→ Preencha a description (gatilhos) e o corpo a partir do contexto do projeto.\n'
