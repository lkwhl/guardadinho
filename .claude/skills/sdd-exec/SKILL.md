---
name: sdd-exec
description: >-
  Executa uma spec de feature já existente em .spec/specs/ — resolve a referência,
  analisa a spec por completo, implementa conforme o design técnico e os critérios de
  aceitação, atualiza o Status ao final e propaga as ADRs aplicadas para o prd.md do
  projeto. Use sempre que o usuário invocar /sdd-exec <ref-da-spec>, ou pedir para
  aplicar, implementar, executar, "rodar" ou "tocar" uma spec/feature já especificada
  (ex.: "implemente a spec 001", "executa a 002-google-agenda"). Palavras-gatilho:
  "executar spec", "implementar spec", "aplicar feature da spec". NÃO use para escrever
  uma nova spec (use sdd-spec) nem para configurar a estrutura SDD do projeto
  (use sdd-setup).
---

# /sdd-exec — Executar uma spec de feature

Receba a **referência de uma spec já existente** (ex.: `/sdd-exec 001-issue-example.md`),
analise-a por completo, implemente a feature conforme o **design técnico** e os
**critérios de aceitação**, **atualize o Status** da spec e **propague as ADRs aplicadas
para o `prd.md`** do projeto. Aplique o princípio SDD: o código deriva da spec, não o
contrário.

Esta skill **não cria specs** (use `sdd-spec`). Ela opera sobre um arquivo
`.spec/specs/<NNN>-<slug>.md` já existente e escreve **exclusivamente na seção de ADRs**
do `prd.md`. Toda interação em **pt-BR**.

```
.spec/
├── prd.md                         # seção de ADRs atualizada ao final
└── specs/
    └── 001-<slug>.md              # spec-alvo: lida, implementada e marcada
```

## Ciclo de status

```
Rascunho ──▶ Em andamento ──▶ Concluída
                  │
                  └──────────▶ Bloqueada   (impedida: dependência/ambiguidade/falha)
```

Status permitidos (exatos): `Rascunho` · `Em andamento` · `Concluída` · `Bloqueada`.
O detalhamento de cada estado, dos pré-requisitos e da validação está em
[references/estados-e-validacao.md](references/estados-e-validacao.md).

## Workflow

Copie o checklist e atualize o progresso a cada fase:

```
Progresso /sdd-exec:
- [ ] Fase 1: Resolver e validar a referência da spec
- [ ] Fase 2: Analisar a spec + contexto do projeto
- [ ] Fase 3: Confirmar pré-requisitos e plano (não inventar)
- [ ] Fase 4: Marcar "Em andamento" e implementar
- [ ] Fase 5: Validar contra os critérios de aceitação
- [ ] Fase 6: Atualizar status final + resumo
- [ ] Fase 7: Propagar ADRs para o prd.md + commit sugerido
```

### Fase 1 — Resolver e validar a referência

1. Extraia a referência do comando (ex.: `001-issue-example.md`, `001-issue-example`
   ou apenas `001`).
2. Confirme que existe `.spec/` na raiz. Se não existir, avise que o projeto não tem
   estrutura SDD e ofereça rodar a skill `sdd-setup`. Não crie `.spec/` aqui.
3. Resolva a referência para **um único arquivo** em `.spec/specs/`. Se for ambígua
   (vários candidatos) ou inexistente, **pare e pergunte** — não escolha por suposição.
   O script da Fase 4 também resolve a referência e falha de forma explícita nesses
   casos.

### Fase 2 — Analisar a spec e o contexto

Leia integralmente antes de qualquer alteração de código (não suponha):

- A **spec-alvo**: Objetivo, Escopo (dentro/fora), RF/RNF, Design técnico, Contratos,
  Dependências, ADRs, Riscos, **Critérios de aceitação** e Plano de implementação.
- `.spec/prd.md` → garanta coerência com produto, stack e restrições.
- As `.agents/skills/` aplicáveis (ex.: `arquitetura`, `convencoes`, `seguranca`,
  `tecnologias/<stack>`) — a implementação **deve** seguir esses padrões.
- O código existente impactado pela feature.

### Fase 3 — Confirmar pré-requisitos e plano

Antes de codar, valide os pré-requisitos descritos em
[references/estados-e-validacao.md](references/estados-e-validacao.md): status atual da
spec, dependências declaradas e informações críticas ausentes. Se faltar algo
essencial, pergunte (múltipla escolha quando possível) ou marque `Bloqueada` (Fase 6) e
pare. Derive o plano de tarefas a partir do "Plano de implementação" da spec.

### Fase 4 — Marcar "Em andamento" e implementar

1. Marque o início (idempotente; não cria specs, não sobrescreve outro conteúdo).
   Derive `SKILL_DIR` a partir do path absoluto deste SKILL.md (que você já leu):

```bash
SKILL_DIR="<diretório absoluto deste SKILL.md>"
bash "$SKILL_DIR/scripts/set-status.sh" "<ref>" "Em andamento"
```

2. Implemente a feature seguindo o Design técnico e as skills de `.agents/skills/`.
   Aplique Clean Code, SOLID e SRP. Implemente apenas o que a spec define — escopo
   fora da spec não entra aqui.

### Fase 5 — Validar contra os critérios de aceitação

Aplique o ciclo **validar → corrigir → repetir**: percorra cada critério de aceitação
(em EARS) e confirme o atendimento por inspeção do código. Verifique a **rastreabilidade**
(cada RF tem código; cada critério mapeia a um RF) e o **gate de simplicidade** (nenhuma
complexidade sem requisito que a justifique). Corrija e revalide os itens que falharem.
Detalhes na Fase 5 de [references/estados-e-validacao.md](references/estados-e-validacao.md).
Execute lint/build/testes **apenas** se a spec exigir explicitamente ou o usuário
autorizar.

### Fase 6 — Atualizar status final

1. Defina o status conforme o resultado da Fase 5: `Concluída` se todos os critérios
   foram atendidos; `Bloqueada` se houver impedimento não resolvido.

```bash
bash "$SKILL_DIR/scripts/set-status.sh" "<ref>" "Concluída"
```

2. Resuma o que foi implementado, os arquivos tocados e os critérios atendidos. Liste
   pendências/bloqueios, se houver.

### Fase 7 — Propagar ADRs para o prd.md

Após a conclusão da implementação, propague as ADRs da spec para o `prd.md` do projeto:

1. Leia a seção de ADRs da spec-alvo (campo "ADRs" ou equivalente no frontmatter/corpo).
2. Leia `.spec/prd.md` e localize a seção de ADRs (ex.: `## ADRs`, `## Decisões de
   Arquitetura` ou equivalente).
   - Se a seção **não existir** no `prd.md`, crie-a ao final do arquivo.
3. Para cada ADR da spec, verifique se já consta no `prd.md` (por título ou ID).
   - **Não existe** → adicione ao final da seção, com: ID/título, decisão, justificativa
     e referência à spec de origem (`spec <NNN>-<slug>`).
   - **Já existe** → não duplique; ignore silenciosamente.
4. Escreva o `prd.md` atualizado. **Não altere nenhuma outra seção do arquivo.**

**Sugira** o commit (não execute sem o usuário pedir):

```bash
git add .
git commit -m "feat: <título da feature> (spec <NNN>)"
```

## Regras de segurança

- Opere somente sobre a spec referenciada e, no `prd.md`, **exclusivamente na seção de
  ADRs** — nunca altere outras seções do PRD nem toque em outras specs.
- Nunca escolha uma spec por suposição quando a referência for ambígua — pergunte.
- O script de status só aceita valores permitidos e falha se a linha `| Status |` não
  existir; não cria nem renumera specs.
- Não duplique ADRs no `prd.md`; verifique existência por título ou ID antes de inserir.
- Não execute a aplicação, builds, lint ou testes para "validar", salvo exigência
  explícita da spec ou do usuário.
- Em ambiguidade técnica, interrompa e apresente alternativas numeradas.
