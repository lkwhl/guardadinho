# Atualização de skills e constituição (Fase 7)

Apoio para reconciliar `.agents/skills/` e `.agents/rules/AGENTS.md`.

## Escopo de edição

| Artefato | Atualizar | Não tocar |
|----------|-----------|-----------|
| `.agents/skills/<dominio>/SKILL.md` | Sim | — |
| `.agents/skills/tecnologias/<stack>/SKILL.md` | Sim / criar se stack nova | — |
| `.agents/rules/AGENTS.md` | Sim (constituição) | Outras rules fora do índice |
| `AGENTS.md` (raiz) | Só se paths mudaram | — |
| Skills globais `~/.cursor/skills/` | **Nunca** | — |

Anatomia de uma boa skill: reutilize critérios de
`sdd-setup/references/anatomia-de-skill.md` (frontmatter, exemplos, anti-padrões).

## Ordem de trabalho

1. **Constituição** — gerenciador de pacotes, idioma, escopo de execução, proibições
   (testes, docker, builds) alinhados ao que o projeto **realmente** usa.
2. **arquitetura** — camadas, pastas, fluxo de dependência observado no código.
3. **convencoes** — nomenclatura, commits, estrutura de testes (se houver).
4. **seguranca** — auth, validação, dados sensíveis detectados.
5. **database** — ORM, migrations, padrões de query.
6. **tecnologias/** — uma skill por stack confirmada; crie pasta nova se stack apareceu
   no código e não tinha skill (use `sdd-skill` ou cópia do template de `sdd-setup`).

## Por skill — checklist de melhoria

- [ ] `description` com gatilhos atualizados (o quê + quando + não usar para).
- [ ] Regras acionáveis com **exemplo real** do projeto (path citável).
- [ ] Anti-padrões que o código **não** deve replicar (dívida legada explícita).
- [ ] Versões/libs alinhadas ao manifesto.
- [ ] Referência ao PRD (seção relevante).
- [ ] Sem placeholders `<...>` literais.
- [ ] < 500 linhas; detalhe extenso em `references/` local da skill se necessário.

## Criar vs. editar skill de tecnologia

| Situação | Ação |
|----------|------|
| Stack nova no código, sem `tecnologias/<stack>/` | Criar skill (idempotente: não sobrescrever se existir) |
| Skill existe, conteúdo genérico | Enriquecer com idioms do repo |
| Stack removida do código | **Não apague** skill sem confirmação; marque como legado no corpo |

## Índice na constituição

Após criar skill nova, registre em `.agents/rules/AGENTS.md` (seção Skills do projeto)
— uma linha por skill, sem duplicar. Mesmo padrão de `sdd-skill` Fase 5.

## Hook (opcional nesta skill)

Se drift incluir comandos lint/test/types, atualize `.agents/hooks/pre-commit.sh` **somente**
se o usuário confirmou na Fase 5. Caso contrário, mencione no resumo como pendência.

## Constituição — regras EARS ubíquas

Invariantes do projeto em forma inequívoca:

```markdown
- O projeto DEVE usar pnpm para dependências TypeScript/JavaScript.
- O projeto NÃO DEVE executar testes unitários salvo solicitação explícita.
```

Ajuste conforme decisões confirmadas (Dockerfile, testes, etc.).
