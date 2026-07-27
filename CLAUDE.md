# CLAUDE.md

> Lido automaticamente no início de toda sessão Claude Code.

## Constituição

Siga **integralmente** as regras em [.agents/rules/AGENTS.md](.agents/rules/AGENTS.md)
em qualquer tarefa neste repositório.

## Contexto de produto

- PRD: [.spec/prd.md](.spec/prd.md)
- Specs de feature: `.spec/specs/` (consulte antes de qualquer decisão de escopo)

## Skills do projeto

Skills vivem em `.agents/skills/` (expostas ao Claude Code via symlinks em
`.claude/skills/`). São carregadas dinamicamente pela `description` — use
`/[nome]` para invocar explicitamente.

| Skill | Quando carregar |
|-------|-----------------|
| `arquitetura` | Estrutura de pastas, camadas, Route Handlers vs. UI |
| `convencoes` | Nomenclatura, formatação, idioms do projeto |
| `seguranca` | Auth (Supabase Auth), RLS, validação de input |
| `database` | Schema Supabase, migrations, RLS policies |
| `projecao-financeira` | Materialização de recorrências, cálculo tributário, projeção de saldo |
| `tecnologias/nextjs` | Next.js 16 App Router, Route Handlers |
| `tecnologias/supabase` | Client Supabase, Auth, RLS |
| `tecnologias/tanstack` | TanStack Query + Table |
| `tecnologias/forms` | react-hook-form + zod |
| `tecnologias/recharts` | Componentes de gráfico do dashboard |
| `tecnologias/pwa-serwist` | Configuração PWA via Serwist |

## Comandos úteis

```bash
# Instalar dependências
npm install

# Lint
npm run lint

# Type-check
npm run typecheck

# Dev server (nunca rodar sem pedido explícito do usuário)
npm run dev
```

## Convenções não óbvias

- Sem testes unitários, CI/CD ou Docker nesta fase — decisão explícita do
  usuário (ver `.spec/prd.md` → Restrições).
- Schema do banco e nomenclatura de código em `snake_case`/português,
  espelhando as colunas do Supabase (ver `.agents/skills/convencoes/`).
- Route Handlers, não Server Actions, para toda mutation.
