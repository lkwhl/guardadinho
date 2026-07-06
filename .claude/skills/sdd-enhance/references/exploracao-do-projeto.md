# Exploração do projeto (Fases 1–3)

Apoio obrigatório para `/sdd-enhance`. Leia antes de varrer ou atualizar artefatos.

## Objetivo

Reconciliar **código real** ↔ **PRD** ↔ **skills** ↔ **constituição**. A exploração
é somente leitura até a Fase 5 (confirmação).

## Escopo: um ou vários projetos

| Cenário | Como tratar |
|---------|-------------|
| Repositório único | `ROOT` = raiz aberta no Cursor |
| Monorepo | Um relatório por pacote relevante (`apps/web`, `packages/api`, …) |
| Multi-repo explícito | Usuário informa paths; um `scan-project.sh` por raiz |
| Workspace sem SDD em subpasta | Avise e ofereça `sdd-setup` na subpasta ou migração |

**Regra:** cada raiz com `.spec/` ou `.agents/` é auditada e atualizada **no próprio
path**. Não misture conteúdo de projetos distintos em um único PRD.

## Fase 1 — Script de varredura

Execute na raiz de cada projeto-alvo:

```bash
SKILL_DIR="<diretório absoluto do SKILL.md do sdd-enhance>"
bash "$SKILL_DIR/scripts/scan-project.sh" "<caminho-raiz>" [--max-depth 4]
```

Salve a saída como nota interna. O script **não altera** arquivos.

## Fase 2 — Leitura dirigida (além do script)

O script não substitui leitura de conteúdo. Após o scan, inspecione conforme sinais:

| Prioridade | Onde | Para atualizar |
|------------|------|----------------|
| Alta | `.spec/prd.md` | Baseline documentado |
| Alta | `AGENTS.md` (raiz) | Entry genérico — coerente com constituição? |
| Alta | `CLAUDE.md` (raiz) | Entry Claude Code — indexa skills, referencia constituição? |
| Alta | `.agents/rules/AGENTS.md` | Constituição completa |
| Alta | `.agents/skills/**/SKILL.md` | Regras condicionais (fonte canônica) |
| Alta | Manifesto principal | Stack, scripts, versões |
| Média | `.claude/rules/constitution.md` | Bridge para constituição |
| Média | `.claude/settings.json` | Hooks/permissões Claude Code |
| Média | `.claude/skills` | Deve ser symlink → `../.agents/skills` |
| Média | `src/`, `app/`, `lib/`, `packages/` | Arquitetura, convenções |
| Média | Configs lint/test/types | Hook e skill `convencoes` |
| Média | Migrations / schema | Skill `database` |
| Baixa | `README`, `docs/` | Objetivo/escopo no PRD |
| Baixa | `.spec/specs/*.md` | Coerência com PRD (não editar specs aqui) |

### Sinais de drift (código vs documentação)

- Stack no manifesto ≠ PRD (framework, versão, gerenciador).
- Padrão de pastas no código ≠ skill `arquitetura`.
- Nomenclatura recorrente ≠ skill `convencoes`.
- Auth/validação no código ≠ `seguranca` ou PRD.
- ORM/queries ≠ skill `database`.
- Scripts `lint`/`test` ≠ hook ou constituição.
- `Dockerfile` existe ≠ PRD infra.
- Skill de tecnologia ausente para stack em uso.
- Constituição exige X; código/skill não reflete.

**Drift de camada Claude Code (reportar, não corrigir automaticamente):**
- `CLAUDE.md` ausente na raiz (apenas se o time usa Claude Code).
- `CLAUDE.md` desatualizado: lista de comandos/skills diverge do projeto real.
- `.claude/skills` é diretório físico em vez de symlink → duplicação com `.agents/skills/`.
- `.claude/rules/constitution.md` ausente ou não referencia `.agents/rules/AGENTS.md`.
- `.claude/settings.json` tem hooks que conflitam com `.agents/hooks/pre-commit.sh`.

## Fase 3 — Matriz de auditoria

Monte antes de perguntar ao usuário:

```markdown
| Área | Estado no código | PRD atual | Skill/constituição | Drift | Ação proposta |
|------|------------------|-----------|-------------------|-------|---------------|
| Stack TS | package.json: pnpm, Next 15 | PRD: npm, Next 14 | tecnologias/next | Sim | Atualizar PRD + skill |
```

Classifique drift:

- **Confirmado** — evidência unívoca; atualizar documentação.
- **Incerto** — sinais conflitantes; perguntar na Fase 4.
- **Intencional** — código legado; documentar como exceção/anti-padrão, não “corrigir” código.

## Multi-projeto — consolidação

1. Relatório de scan **por raiz**.
2. Matriz de auditoria **por raiz**.
3. Resumo executivo único: quantos drifts, quais arquivos serão tocados.
4. Atualizações **sempre no path de origem** de cada artefato.

## Proibido nesta fase

- Editar PRD, skills ou constituição.
- Rodar build, testes ou aplicação.
- Alterar código de produção.
- Alterar specs em `.spec/specs/` (fora do escopo desta skill, salvo pedido explícito).
