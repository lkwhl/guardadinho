---
name: sdd-enhance
description: >-
  Audita o estado real do projeto (ou vários projetos), reconcilia código com PRD e
  skills SDD existentes, e atualiza .spec/prd.md e .agents/skills/ para refletir
  regras e stack atuais. Use quando o usuário invocar /sdd-enhance, ou pedir para
  melhorar, atualizar, sincronizar ou enriquecer o PRD e as skills do projeto com base
  no código existente. Palavras-gatilho: "enhance SDD", "atualizar PRD", "melhorar
  skills do projeto", "sincronizar documentação", "auditar SDD". NÃO use para setup
  inicial (sdd-setup), nova spec de feature (sdd-spec), executar spec (sdd-exec) nem
  criar skill isolada (sdd-skill).
---

# /sdd-enhance — Reconciliar PRD e skills com o projeto real

Explore a estrutura e o código do projeto-alvo (ou de **vários paths** informados),
compare com `.spec/prd.md` e `.agents/skills/`, e **atualize** esses artefatos para
refletir o estado e as regras **atuais**. Toda interação e conteúdo em **pt-BR**.

```
projeto/
├── AGENTS.md               # entry genérico — atualizado se drift
├── CLAUDE.md               # entry Claude Code — atualizado se drift
├── .spec/
│   └── prd.md              # atualizado neste fluxo
├── .agents/                # CANONICAL — fonte única
│   ├── rules/AGENTS.md     # constituição — atualizada se drift
│   └── skills/             # domínio + tecnologias — enriquecidas
└── .claude/
    ├── rules/constitution.md  # bridge → atualizada se drift
    ├── settings.json          # hooks/permissões — auditado, não reescrito
    └── skills -> ../.agents/skills  # symlink — verificar integridade
```

Esta skill **não** cria a estrutura SDD do zero (`sdd-setup`), **não** escreve specs
de feature (`sdd-spec`), **não** implementa código (`sdd-exec`) e **não** altera
`.spec/specs/` salvo pedido explícito do usuário.

## Princípios

- **Código e configs são evidência**; PRD e skills devem convergir para eles.
- **Explorar antes de editar** — scan + leitura dirigida + matriz de auditoria.
- **Perguntar só na incerteza** — drift confirmado atualiza; legado/intencional exige
  confirmação (ver [references/auditoria-e-validacao.md](references/auditoria-e-validacao.md)).
- **Edição cirúrgica** — preserve ADRs, IDs e conteúdo válido; melhore, não reescreva.
- **Um PRD por raiz SDD** — em monorepo/multi-repo, audite e atualize cada raiz no seu path.

## Workflow

Copie o checklist e atualize o progresso:

```
Progresso /sdd-enhance:
- [ ] Fase 0: Definir escopo (raiz(es) a auditar)
- [ ] Fase 1: Validar estrutura SDD mínima
- [ ] Fase 2: Varredura (scan-project.sh) + leitura dirigida
- [ ] Fase 3: Matriz de auditoria (drift código ↔ PRD ↔ skills)
- [ ] Fase 4: Perguntas (somente incertezas)
- [ ] Fase 5: Resumo pré-edição + confirmação do usuário
- [ ] Fase 6: Atualizar PRD
- [ ] Fase 7: Atualizar skills e constituição
- [ ] Fase 8: Autorrevisão + resumo final + commit sugerido
```

### Fase 0 — Definir escopo

1. Raiz padrão: diretório do projeto aberto no Cursor.
2. Se o usuário citar **outros paths** (monorepo, API + web, multi-repo), liste cada
   raiz a auditar.
3. Confirme se o escopo inclui **apenas documentação SDD** (PRD + skills + constituição)
   — padrão — ou também hook/scripts (só se pedido).

### Fase 1 — Validar estrutura SDD

Por raiz:

- Existe `.spec/prd.md` **ou** `.agents/skills/`?
- Se **nenhum** → avise e ofereça `sdd-setup`. Não invente estrutura aqui.
- Se parcial (só PRD ou só skills) → prossiga e reporte lacunas no resumo.

Verifique a **camada Claude Code**:
- `CLAUDE.md` (raiz) existe? Conteúdo coerente com `AGENTS.md` e `.agents/rules/AGENTS.md`?
- `.claude/skills` é symlink para `../.agents/skills`? Se for diretório físico (duplicação), reporte como drift.
- `.claude/rules/constitution.md` referencia `.agents/rules/AGENTS.md`?
- `.claude/settings.json` existe? (ausência não é drift — é opcional)

Reporte lacunas Claude Code no resumo da Fase 5 com ação sugerida (não as trate como drift crítico se o time não usa Claude Code).

Leia [references/exploracao-do-projeto.md](references/exploracao-do-projeto.md) antes da Fase 2.

### Fase 2 — Varredura e leitura

Por raiz, execute:

```bash
SKILL_DIR="<diretório absoluto deste SKILL.md>"
bash "$SKILL_DIR/scripts/scan-project.sh" "<caminho-raiz>" [--max-depth 4]
```

Em seguida, leitura dirigida conforme a referência de exploração: manifestos, pastas de
código, configs, PRD, constituição e cada `SKILL.md` existente.

### Fase 3 — Matriz de auditoria

Monte a tabela drift (área × código × PRD × skill × ação). Classifique cada linha:
**Confirmado**, **Incerto** ou **Intencional (legado)**.

Detalhes em [references/exploracao-do-projeto.md](references/exploracao-do-projeto.md).

### Fase 4 — Perguntas (somente incerteza)

Pergunte apenas itens **Incertos** ou destrutivos (remover seção, apagar skill,
renumerar RF). Use `AskQuestion` quando couber.

Roteiro em [references/auditoria-e-validacao.md](references/auditoria-e-validacao.md).

### Fase 5 — Resumo pré-edição

Publique o resumo planejado (arquivos, tipo de mudança, exclusões). **Não grave arquivos**
sem confirmação explícita do usuário.

### Fase 6 — Atualizar PRD

Edite `.spec/prd.md` por seção, seguindo
[references/atualizacao-do-prd.md](references/atualizacao-do-prd.md):

- Priorize **Stack**, **Restrições**, **RF/RNF** e **Escopo** quando houver drift.
- Preserve ADRs e IDs salvo confirmação em contrário.
- Remova `[NECESSITA CLARIFICAÇÃO]` resolvidos pela auditoria.

### Fase 7 — Atualizar skills e constituição

Para cada skill impactada na matriz, enriqueça conforme
[references/atualizacao-de-skills.md](references/atualizacao-de-skills.md):

- Domínio: `arquitetura`, `convencoes`, `seguranca`, `database`.
- Tecnologia: `tecnologias/<stack>/` — criar se stack nova e usuário confirmou.
- Atualize `.agents/rules/AGENTS.md` quando invariantes (gerenciador, testes, docker,
  idioma) divergirem do repo.
- Registre skills novas no índice da constituição.

### Fase 8 — Autorrevisão e entrega

1. Percorra o checklist em [references/auditoria-e-validacao.md](references/auditoria-e-validacao.md).
2. Resuma: projetos auditados, arquivos alterados, drifts corrigidos, pendências.
3. **Sugira** o commit (não execute sem pedido):

```bash
git add .spec/prd.md .agents/ AGENTS.md
git commit -m "docs(sdd): reconciliar PRD e skills com estado do projeto"
```

## Referências

| Arquivo | Uso |
|---------|-----|
| [exploracao-do-projeto.md](references/exploracao-do-projeto.md) | Scan, leitura, matriz, multi-projeto |
| [atualizacao-do-prd.md](references/atualizacao-do-prd.md) | Regras por seção do PRD |
| [atualizacao-de-skills.md](references/atualizacao-de-skills.md) | Skills, constituição, hook opcional |
| [auditoria-e-validacao.md](references/auditoria-e-validacao.md) | Perguntas, resumo, checklist |

Anatomia de skills: `sdd-setup/references/anatomia-de-skill.md` (quando criar/enriquecer).

## Regras de segurança

- Somente leitura até a Fase 5 confirmada.
- Não altere código de produção, specs de feature nem skills globais
  (`~/.cursor/skills/` ou `~/.claude/skills/`).
- Não sobrescreva arquivos inteiros sem necessidade; não apague ADRs sem confirmação.
- Não substitua `.claude/skills` (symlink) por um diretório físico — isso quebraria a
  única fonte de verdade. Se detectar isso como drift, apresente o comando de correção
  ao usuário em vez de corrigir automaticamente.
- Não execute aplicação, build, lint ou testes salvo pedido explícito.
- Em ambiguidade técnica, interrompa e apresente alternativas numeradas.
- Em monorepo, não fundir PRDs de pacotes distintos em um único arquivo.
