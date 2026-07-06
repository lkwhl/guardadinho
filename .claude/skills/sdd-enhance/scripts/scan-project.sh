#!/usr/bin/env bash
#
# scan-project.sh — varredura determinística da estrutura e sinais do projeto.
#
# Uso:
#   bash scan-project.sh [caminho-raiz] [--max-depth N]
#
# Saída: relatório em Markdown no stdout (para a Fase 2 do sdd-enhance).
# Idempotente e somente leitura. Compatível com macOS (bash 3.2) e Linux.

set -euo pipefail

ROOT="${1:-.}"
MAX_DEPTH=4

shift || true
while [[ $# -gt 0 ]]; do
  case "$1" in
    --max-depth)
      MAX_DEPTH="${2:?--max-depth requer um número}"
      shift 2
      ;;
    *)
      echo "Argumento desconhecido: $1" >&2
      exit 2
      ;;
  esac
done

if [[ ! -d "$ROOT" ]]; then
  echo "Diretório inexistente: $ROOT" >&2
  exit 1
fi

ROOT="$(cd "$ROOT" && pwd)"
readonly ROOT MAX_DEPTH

section() { printf '\n## %s\n\n' "$1"; }
subsection() { printf '### %s\n\n' "$1"; }
bullet() { printf -- '- %s\n' "$1"; }
code_block() { printf '```\n%s\n```\n' "$1"; }

first_existing() {
  local f
  for f in "$@"; do
    if [[ -e "$ROOT/$f" ]]; then
      echo "$f"
      return 0
    fi
  done
  return 1
}

grep_manifest_field() {
  local file="$1" pattern="$2"
  if [[ -f "$ROOT/$file" ]]; then
    grep -E "$pattern" "$ROOT/$file" 2>/dev/null | head -5 || true
  fi
}

count_files() {
  local dir="$1" pattern="$2"
  if [[ -d "$ROOT/$dir" ]]; then
    find "$ROOT/$dir" -type f -name "$pattern" 2>/dev/null | wc -l | tr -d ' '
  else
    echo "0"
  fi
}

printf '# Relatório de varredura — %s\n' "$ROOT"
printf '> Gerado por sdd-enhance/scripts/scan-project.sh — somente leitura.\n'
printf '> Data: %s\n' "$(date -u '+%Y-%m-%dT%H:%M:%SZ' 2>/dev/null || date '+%Y-%m-%dT%H:%M:%SZ')"

section "Estrutura SDD"

# Entry points raiz
for path in AGENTS.md CLAUDE.md; do
  if [[ -e "$ROOT/$path" ]]; then
    bullet "**$path** — arquivo"
  else
    bullet "**$path** — ausente"
  fi
done

# .spec/
for path in .spec/prd.md .spec/specs; do
  if [[ -e "$ROOT/$path" ]]; then
    if [[ -d "$ROOT/$path" ]]; then
      n="$(find "$ROOT/$path" -type f 2>/dev/null | wc -l | tr -d ' ')"
      bullet "**$path/** — diretório ($n arquivo(s))"
    else
      bullet "**$path** — arquivo"
    fi
  else
    bullet "**$path** — ausente"
  fi
done

# .agents/ — fonte canônica
for path in .agents/rules/AGENTS.md .agents/skills .agents/hooks; do
  if [[ -e "$ROOT/$path" ]]; then
    if [[ -d "$ROOT/$path" ]]; then
      n="$(find "$ROOT/$path" -type f 2>/dev/null | wc -l | tr -d ' ')"
      bullet "**$path/** — diretório ($n arquivo(s))"
    else
      bullet "**$path** — arquivo"
    fi
  else
    bullet "**$path** — ausente"
  fi
done

# .claude/ — Claude Code layer
for path in .claude/rules/constitution.md .claude/settings.json; do
  if [[ -e "$ROOT/$path" ]]; then
    bullet "**$path** — arquivo"
  else
    bullet "**$path** — ausente"
  fi
done
# .claude/skills pode ser symlink ou diretório
if [[ -L "$ROOT/.claude/skills" ]]; then
  target="$(readlink "$ROOT/.claude/skills" 2>/dev/null || echo '?')"
  bullet "**.claude/skills** — symlink → $target"
elif [[ -d "$ROOT/.claude/skills" ]]; then
  n="$(find "$ROOT/.claude/skills" -type f 2>/dev/null | wc -l | tr -d ' ')"
  bullet "**.claude/skills/** — diretório ($n arquivo(s))"
else
  bullet "**.claude/skills** — ausente"
fi

section "Manifestos e lockfiles"
manifests=(
  package.json pnpm-lock.yaml package-lock.json yarn.lock
  composer.json composer.lock
  pyproject.toml requirements.txt Pipfile poetry.lock
  go.mod go.sum
  pom.xml build.gradle build.gradle.kts
  Gemfile Gemfile.lock
  Cargo.toml Cargo.lock
  deno.json bun.lockb
)
found=0
for m in "${manifests[@]}"; do
  if [[ -f "$ROOT/$m" ]]; then
    bullet "$m"
    found=1
  fi
done
[[ $found -eq 0 ]] && bullet "(nenhum manifesto detectado na raiz)"

subsection "Scripts (package.json)"
if [[ -f "$ROOT/package.json" ]]; then
  scripts="$(grep -E '"scripts"' -A 30 "$ROOT/package.json" 2>/dev/null | head -35 || true)"
  [[ -n "$scripts" ]] && code_block "$scripts"
fi

section "Infra e qualidade"
for f in Dockerfile docker-compose.yml docker-compose.yaml .dockerignore \
         vitest.config.ts vitest.config.js jest.config.ts jest.config.js \
         phpunit.xml phpunit.xml.dist pytest.ini ruff.toml .eslintrc .eslintrc.cjs \
         biome.json tsconfig.json .pre-commit-config.yaml; do
  if [[ -f "$ROOT/$f" ]]; then
    bullet "$f"
  fi
done

section "Skills do projeto (.agents/skills)"
if [[ -d "$ROOT/.agents/skills" ]]; then
  while IFS= read -r skill; do
    rel="${skill#$ROOT/}"
    name="$(grep -E '^name:' "$skill" 2>/dev/null | head -1 | sed 's/^name:[[:space:]]*//')"
    bullet "$rel ${name:+(name: $name)}"
  done < <(find "$ROOT/.agents/skills" -name 'SKILL.md' 2>/dev/null | sort)
else
  bullet "(pasta .agents/skills ausente)"
fi

section "Specs de feature (.spec/specs)"
if [[ -d "$ROOT/.spec/specs" ]]; then
  while IFS= read -r spec; do
    rel="${spec#$ROOT/}"
    bullet "$rel"
  done < <(find "$ROOT/.spec/specs" -name '*.md' 2>/dev/null | sort)
else
  bullet "(pasta .spec/specs ausente ou vazia)"
fi

section "Árvore de diretórios (profundidade ≤ $MAX_DEPTH)"
tree_out=""
if command -v tree >/dev/null 2>&1; then
  tree_out="$(tree -L "$MAX_DEPTH" -I 'node_modules|.git|dist|build|vendor|coverage|.next|.turbo|__pycache__|.venv|venv' "$ROOT" 2>/dev/null || true)"
fi
if [[ -z "$tree_out" ]]; then
  tree_out="$(find "$ROOT" \
    -maxdepth "$MAX_DEPTH" \
    \( -name node_modules -o -name .git -o -name dist -o -name build -o -name vendor -o -name coverage -o -name .next -o -name .turbo -o -name __pycache__ -o -name .venv -o -name venv \) -prune \
    -o -print 2>/dev/null | sed "s|^$ROOT||" | sort | head -200)"
  if [[ "$(echo "$tree_out" | wc -l | tr -d ' ')" -ge 200 ]]; then
    tree_out="${tree_out}"$'\n'"… (truncado em 200 entradas)"
  fi
fi
code_block "$tree_out"

section "Contagens úteis"
bullet "Arquivos em src/: $(count_files src '*')"
bullet "Arquivos em app/: $(count_files app '*')"
bullet "Migrations: $(count_files database/migrations '*.php'; count_files prisma/migrations '*'; count_files db/migrate '*')"

section "Monorepo / workspaces"
if [[ -f "$ROOT/package.json" ]]; then
  ws="$(grep -E '"(workspaces|pnpm\.workspaces)"' "$ROOT/package.json" 2>/dev/null || true)"
  [[ -n "$ws" ]] && bullet "Workspaces detectados em package.json"
fi
for f in pnpm-workspace.yaml lerna.json nx.json turbo.json; do
  [[ -f "$ROOT/$f" ]] && bullet "$f"
done

section "Fim do relatório"
printf '\n'
