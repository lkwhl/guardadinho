#!/usr/bin/env bash
#
# scaffold.sh — cria a árvore de pastas Spec-Driven Development (SDD).
#
# Uso:
#   bash scaffold.sh [stack ...]
#
# Exemplos:
#   bash scaffold.sh                 # estrutura base, tecnologias/ vazia
#   bash scaffold.sh laravel react   # + skills/tecnologias/{laravel,react}
#
# Idempotente: cria apenas o que falta. NUNCA sobrescreve arquivos com conteúdo.
# Compatível com macOS (bash 3.2) e Linux.
#
# Estrutura gerada:
#   AGENTS.md               ← entry para agentes genéricos (Cursor, Codex, Copilot…)
#   CLAUDE.md               ← entry para Claude Code
#   .spec/prd.md
#   .agents/                ← CANONICAL: rules + skills + hooks (fonte única)
#     rules/AGENTS.md
#     hooks/pre-commit.sh
#     skills/<domínio>/SKILL.md
#     skills/tecnologias/<stack>/SKILL.md
#   .claude/                ← Claude Code layer
#     rules/constitution.md
#     settings.json
#     skills/ → ../. agents/skills  (symlink — habilita dynamic loading)

set -euo pipefail

readonly DOMAIN_SKILLS=("arquitetura" "convencoes" "seguranca" "database")

log() { printf '  %s %s\n' "$1" "$2"; }

# Cria diretório se não existir.
ensure_dir() {
  local dir="$1"
  if [[ -d "$dir" ]]; then
    log "·" "$dir (já existe)"
  else
    mkdir -p "$dir"
    log "+" "$dir"
  fi
}

# Cria arquivo vazio apenas se não existir (preserva conteúdo já escrito).
ensure_file() {
  local file="$1"
  if [[ -e "$file" ]]; then
    log "·" "$file (preservado)"
  else
    touch "$file"
    log "+" "$file"
  fi
}

# Cria symlink relativo apenas se não existir; não sobrescreve.
ensure_symlink() {
  local link="$1" target="$2"
  if [[ -e "$link" || -L "$link" ]]; then
    log "·" "$link (preservado)"
  else
    ln -s "$target" "$link"
    log "+" "$link → $target"
  fi
}

main() {
  local stacks=("$@")

  echo "→ Criando estrutura SDD em: $(pwd)"

  # ── Entry points raiz ─────────────────────────────────────────────────────
  # AGENTS.md: agentes genéricos (Cursor, Codex, Copilot, Windsurf, Gemini…)
  ensure_file "AGENTS.md"
  # CLAUDE.md: Claude Code
  ensure_file "CLAUDE.md"

  # ── .spec/ ────────────────────────────────────────────────────────────────
  ensure_dir ".spec"
  ensure_file ".spec/prd.md"

  # ── .agents/ — fonte canônica (agnóstica de IDE) ──────────────────────────
  ensure_dir ".agents/rules"
  ensure_file ".agents/rules/AGENTS.md"

  ensure_dir ".agents/hooks"
  ensure_file ".agents/hooks/pre-commit.sh"
  chmod +x ".agents/hooks/pre-commit.sh" 2>/dev/null || true

  # Skills de domínio
  local skill
  for skill in "${DOMAIN_SKILLS[@]}"; do
    ensure_dir ".agents/skills/${skill}"
    ensure_file ".agents/skills/${skill}/SKILL.md"
  done

  # Skills de tecnologia — uma pasta por stack informada
  ensure_dir ".agents/skills/tecnologias"
  local stack
  for stack in "${stacks[@]:-}"; do
    [[ -z "$stack" ]] && continue
    ensure_dir ".agents/skills/tecnologias/${stack}"
    ensure_file ".agents/skills/tecnologias/${stack}/SKILL.md"
  done

  # ── .claude/ — camada Claude Code ─────────────────────────────────────────
  # rules/constitution.md: re-expõe a constituição para re-injeção no compaction
  ensure_dir ".claude/rules"
  ensure_file ".claude/rules/constitution.md"

  # settings.json: hooks e permissões no formato Claude Code
  ensure_file ".claude/settings.json"

  # skills/ → symlink para .agents/skills/
  # Habilita dynamic skill loading no Claude Code sem duplicar conteúdo.
  # Symlink é relativo: de .claude/ aponta ../. agents/skills
  ensure_symlink ".claude/skills" "../.agents/skills"

  echo "✓ Estrutura criada. Próximo: preencher os arquivos a partir dos assets/ da skill."
}

main "$@"
