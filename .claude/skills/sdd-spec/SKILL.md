---
name: sdd-spec
description: >-
  Gera uma spec de feature estruturada e versionada em .spec/specs/ a partir de uma
  descrição em linguagem natural, seguindo Spec-Driven Development (spec antes de
  código). Use sempre que o usuário invocar /sdd-spec, ou pedir para criar, escrever
  ou planejar uma spec, especificação, RFC ou plano técnico de uma funcionalidade ou
  integração antes de implementar — mesmo que não diga a palavra "spec". Palavras-
  gatilho: "criar spec", "especificar feature", "planejar integração", "documento
  técnico da funcionalidade". NÃO use para configurar a estrutura SDD do projeto
  (use sdd-setup) nem para implementar/executar uma spec já escrita (use sdd-exec);
  não edite o prd.md por aqui nem reconcilie PRD/skills com o código (use sdd-enhance).
---

# /sdd-spec — Gerar spec de feature

Transforme uma descrição livre (ex.: `/sdd-spec Criar uma integração com o Google
Agenda usando OAuth do usuário`) em uma **spec de feature** completa, estruturada e
versionada em `.spec/specs/`. Aplique o princípio SDD: **spec antes de código.**

Uma spec descreve **uma funcionalidade ou integração** — não confunda com o `prd.md`,
que é a spec geral do produto. As specs de feature derivam do PRD e o referenciam.
Toda interação e todo o conteúdo gerado em **pt-BR**.

Princípios desta skill:

- **O quê/porquê, não o como.** A spec captura comportamento e restrições; stack,
  classes e algoritmos ficam no Design técnico (nível de arquitetura) e nas ADRs.
- **Requisitos testáveis (EARS).** RF e critérios de aceitação seguem os cinco padrões
  EARS em pt-BR (ver [references/diretrizes-de-spec.md](references/diretrizes-de-spec.md)).
- **Perguntar antes de escrever.** A Fase 3 percorre o questionário (ver
  [references/questionario-de-clarificacao.md](references/questionario-de-clarificacao.md)):
  com PRD/código, **pergunte só incertezas**; sem contexto, **rodadas completas**.
  Rodada 7 (confirmação) é sempre obrigatória. Não crie o arquivo da spec antes dela.
- **Não inventar.** Itens **incertos** exigem pergunta. Itens **certos** no PRD/código
  usam citação, sem pergunta redundante. Marcadores `[NECESSITA CLARIFICAÇÃO]` só para
  lacunas **não essenciais** após a Rodada 7.

```
.spec/
├── prd.md                         # spec geral do produto (não tocar aqui)
└── specs/
    ├── 001-<slug>.md              # specs de feature, numeradas
    └── 002-<slug>.md
```

## Workflow

Copie o checklist e atualize o progresso a cada fase:

```
Progresso /sdd-spec:
- [ ] Fase 1: Interpretar a descrição e checar pré-requisitos
- [ ] Fase 2: Coletar contexto do projeto (PRD, código, specs existentes)
- [ ] Fase 3: Rodadas de clarificação (7 rodadas — ver questionário)
  - [ ] Rodada 1: Objetivo, contexto e escopo
  - [ ] Rodada 2: Atores, personas e jornadas
  - [ ] Rodada 3: Comportamento funcional e regras de negócio
  - [ ] Rodada 4: Dados, integrações e contratos
  - [ ] Rodada 5: RNF, segurança e cenários de exceção
  - [ ] Rodada 6: Dependências, ADRs e critérios de aceitação
  - [ ] Rodada 7: Confirmação final do resumo
- [ ] Fase 4: Criar o arquivo da spec (script) — somente após Fase 3
- [ ] Fase 5: Preencher a spec a partir do modelo (EARS + rastreabilidade)
- [ ] Fase 6: Passe residual + checklist de autorrevisão
- [ ] Fase 7: Resumo + próximos passos
```

### Fase 1 — Interpretar e checar pré-requisitos

1. Extraia da descrição o **objetivo da feature**, os atores e as palavras-chave
   técnicas (ex.: "Google Agenda", "OAuth", "usuário").
2. Derive um **slug kebab-case** curto e descritivo (ex.: `google-agenda-oauth`).
3. Verifique se existe `.spec/` na raiz:
   - **Não existe** → avise que o projeto não tem estrutura SDD e ofereça rodar a
     skill `sdd-setup` antes. Não crie `.spec/` manualmente aqui.
   - **Existe** → siga.

### Fase 2 — Coletar contexto do projeto

Reúna contexto real antes de escrever (não suponha):

- Leia `.spec/prd.md` → objetivo, stack, restrições e personas. A spec deve ser
  coerente com o PRD e referenciá-lo.
- Liste `.spec/specs/` → evite duplicar uma spec existente e identifique dependências
  entre features.
- Inspecione o código relevante e as `.agents/skills/` aplicáveis (ex.: `seguranca`,
  `tecnologias/<stack>`) para alinhar a abordagem técnica aos padrões do projeto.

### Fase 3 — Rodadas de clarificação (obrigatório)

**Leia na íntegra** [references/questionario-de-clarificacao.md](references/questionario-de-clarificacao.md)
antes da primeira pergunta. Esta fase **bloqueia** as Fases 4–5 até conclusão.

#### Projeto com contexto (PRD + código) — brownfield

A Fase 2 costuma fornecer evidência. Aplique o critério de **certeza** do questionário:

1. Classifique cada item ★ como **certo** (PRD/código/specs existentes, unívoco) ou
   **incerto** (ausente, ambíguo ou conflitante).
2. **Pergunte apenas itens incertos**, agrupados por rodada/tema. Rodada sem incertezas ★
   pode ser dispensada (registre "certo por contexto" com citação).
3. **Não repita** pergunta sobre o que o PRD ou o código já define com clareza.
4. **Rodada 7 (sempre):** resumo com fatos do contexto + respostas do usuário +
   confirmação explícita.

#### Sem contexto suficiente (feature nova sem PRD/código aplicável)

1. **Sete rodadas** com questionário completo.
2. **Mínimo de 8 perguntas substantivas** por rodada. Use `AskQuestion` quando couber.
3. **Gate por rodada:** itens ★ incertos exigem resposta antes de avançar.

Regras comuns (ambos os modos):

- **Não crie arquivos** nem rascunhe a spec antes da Rodada 7.
- **Não infira** itens incertos. Cite PRD/trecho de código para itens certos.
- Itens ★ **incertos** bloqueiam; itens ★ **certos** não exigem pergunta redundante.

Lacunas comuns que **nunca** devem ser assumidas (devem aparecer nas rodadas):

- Escopo dentro/fora, integrações (credenciais, escopos, sandbox/prod), persistência e
  LGPD, jornadas e estados, critérios de aceitação verificáveis, RNF mensurável.

Se após a Rodada 7 restar lacuna **não essencial**, registre `[NECESSITA CLARIFICAÇÃO]`
na Fase 5 e resolva na Fase 6. **Nunca** finalize com marcadores em requisitos ★.

### Fase 4 — Criar o arquivo da spec

Execute o script determinístico (numeração sequencial automática; nunca sobrescreve).
Derive `SKILL_DIR` a partir do path absoluto deste SKILL.md (que você já leu):

```bash
SKILL_DIR="<diretório absoluto deste SKILL.md>"
bash "$SKILL_DIR/scripts/new-spec.sh" "<slug-kebab-case>"
```

O script cria `.spec/specs/<NNN>-<slug>.md` a partir do modelo e imprime o caminho.
Rode na raiz do projeto-alvo.

### Fase 5 — Preencher a spec

Abra o arquivo criado e preencha **todas as seções** do modelo
([assets/spec.template.md](assets/spec.template.md)) com o contexto real das Fases 2 e
3. As diretrizes detalhadas, seção a seção, estão em
[references/diretrizes-de-spec.md](references/diretrizes-de-spec.md). Em resumo:

- Substitua o título e remova todos os marcadores `__...__` e `<...>`.
- Escreva **histórias de usuário** (`Como <papel>, quero <capacidade>, para <benefício>`)
  e derive os RF delas.
- Escreva cada **RF e cada critério de aceitação em EARS** (ubíquo, evento, estado,
  indesejado, opcional) — comportamento observável e testável, não implementação.
- Garanta **rastreabilidade**: História → RF → Critério → ADR (anote a origem entre
  parênteses, ex.: `RF02 (HU01)`).
- Torne os RNF **mensuráveis** (sem termos vagos como "rápido").
- Inclua design técnico (nível de arquitetura), contratos (API/dados), dependências e
  ADRs com o **motivo**, as alternativas descartadas e o RF que cada uma atende.
- Em "Skills relacionadas", aponte as `.agents/skills/` que regem a implementação.
- Não escreva código de produção: a spec descreve o "o quê" e o "porquê"; o plano de
  implementação lista tarefas de alto nível.
- Onde faltar informação essencial, registre `[NECESSITA CLARIFICAÇÃO: pergunta]` em vez
  de assumir.

### Fase 6 — Passe residual e autorrevisão

1. **Passe residual:** se restarem marcadores `[NECESSITA CLARIFICAÇÃO]` (lacunas
   **não essenciais** pós-Rodada 7), pergunte ao usuário em rodada dedicada, aplique as
   respostas e remova os marcadores. Não conclua a spec com marcadores pendentes. Se
   surgirem lacunas ★, **volte mentalmente à Fase 3** — não feche a spec inferindo.
2. **Checklist de autorrevisão:** percorra o checklist ao final do template (funciona
   como "teste unitário" da spec). Para cada item reprovado, refine a spec. Aplique
   também o gate de simplicidade: remova complexidade não justificada por um requisito.

### Fase 7 — Resumo e próximos passos

1. Informe o caminho da spec criada e um resumo de 1–2 linhas.
2. Liste lacunas que ficaram em aberto (se houver).
3. Indique que a implementação é feita pela skill `sdd-exec` (que também atualiza o
   `Status` ao final).
4. **Sugira** o commit (não execute sem o usuário pedir):

```bash
git add .spec/specs/<NNN>-<slug>.md
git commit -m "docs(spec): <título da feature>"
```

## Regras de segurança

- Nunca sobrescreva uma spec existente; o script falha se o arquivo já existir.
- Não altere `.spec/prd.md` neste fluxo.
- Não implemente a feature nem execute a aplicação/builds/testes, salvo solicitação
  explícita. Esta skill produz a spec, não o código.
- Em ambiguidade técnica, interrompa e apresente alternativas numeradas.
- Com contexto rico (brownfield), não inflacione perguntas sobre o que já está certo no
  PRD/código. Sem contexto, o questionário completo define o mínimo de profundidade.
