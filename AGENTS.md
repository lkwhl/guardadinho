<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# AGENTS.md

> Ponteiro raiz para agentes genéricos (Cursor, Codex, Copilot, Windsurf, Gemini…).
> Para Claude Code, o entry point equivalente é `CLAUDE.md` (também na raiz).

## Constituição

Siga **integralmente** as regras em [.agents/rules/AGENTS.md](.agents/rules/AGENTS.md)
em qualquer tarefa neste repositório.

## Contexto de produto

Antes de decisões de escopo, consulte o PRD em [.spec/prd.md](.spec/prd.md) e as
specs de feature em `.spec/specs/`.

## Skills

Carregue automaticamente as skills de `.agents/skills/` cuja `description`
corresponda à tarefa (domínios e tecnologias do projeto).
