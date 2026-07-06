---
name: sdd-setup
description: >-
  Cria e popula a estrutura de Spec-Driven Development (.spec/ + .agents/) de um
  projeto — PRD, constituição AGENTS.md, hook de pré-commit e skills por domínio e
  por tecnologia. Use sempre que o usuário pedir para configurar ou iniciar SDD,
  estruturar specs, criar a pasta .agents/ ou o AGENTS.md, montar contexto
  persistente para a IA, ou mencionar "setup de specs", "spec-driven development",
  "constituição da IA" ou "skills de projeto"; vale tanto para repositório novo
  (greenfield) quanto para adoção em projeto existente (brownfield). NÃO use para
  escrever uma spec de feature individual (use a skill sdd-spec) nem para
  implementar/executar uma spec já escrita (use a skill sdd-exec) nem reconciliar PRD/skills
  com o código existente (use a skill sdd-enhance).
---

# Setup de Spec-Driven Development (SDD)

Configure a estrutura que dá à IA **inteligência de projeto** (contexto persistente
e versionado no Git), em vez de depender da memória de uma única sessão. Toda
interação e todo o conteúdo gerado devem ser em **pt-BR**.

Estrutura final do projeto-alvo:

```
projeto/
├── AGENTS.md                       # entry genérico (Cursor, Codex, Copilot, Windsurf…)
├── CLAUDE.md                       # entry Claude Code (< 200 linhas, indexa .agents/)
├── .spec/
│   └── prd.md                      # produto, escopo, stack, requisitos
├── .agents/                        # CANONICAL — fonte única de regras e skills
│   ├── rules/
│   │   └── AGENTS.md               # constituição completa da IA
│   ├── hooks/
│   │   └── pre-commit.sh           # automação determinística pré-commit
│   └── skills/
│       ├── arquitetura/SKILL.md    # skill de domínio
│       ├── convencoes/SKILL.md     # skill de domínio
│       ├── seguranca/SKILL.md      # skill de domínio
│       ├── database/SKILL.md       # skill de domínio
│       └── tecnologias/
│           └── <stack>/SKILL.md    # uma skill por tecnologia confirmada
├── .claude/                        # Claude Code layer
│   ├── rules/
│   │   └── constitution.md         # re-expõe .agents/rules/AGENTS.md (re-inject)
│   ├── settings.json               # hooks e permissões Claude Code
│   └── skills -> ../.agents/skills # symlink — habilita dynamic loading sem duplicar
└── src/
```

### Convenção dual-IDE

| Camada | Propósito | Lida por |
|--------|-----------|----------|
| `AGENTS.md` (raiz) | Entry genérico, ponteiro para `.agents/` | Cursor, Codex, Copilot, Windsurf, Gemini… |
| `CLAUDE.md` (raiz) | Entry Claude Code, indexa skills e constitution | Claude Code |
| `.agents/` | **Fonte única** — rules, skills, hooks | Todos (via entry points acima) |
| `.claude/` | Extensões Claude Code — settings, re-inject | Apenas Claude Code |

`.claude/skills` é um **symlink** para `../.agents/skills`, eliminando duplicação.
Skills criadas em `.agents/skills/` ficam automaticamente visíveis ao Claude Code.

## Por que esta estrutura

Cada decisão de projeto precisa de um lar único e versionado, para que a IA não
reinterprete o contexto a cada sessão. A regra de ouro: **se uma decisão precisa ser
explicada a um novo integrante do time, ela vive em uma destas camadas — não em uma
conversa informal.** As camadas separam responsabilidades (SRP): produto (`prd.md`),
conduta global (`AGENTS.md`) e conhecimento condicional por domínio/tecnologia
(`skills/`).

## Princípios (não violar)

1. **Spec antes de código** — o contexto é definido antes da implementação.
2. **Specs vivem no repositório** — versionadas via Git, lado a lado com o código.
3. **Uma responsabilidade por arquivo** — cada pasta/arquivo cobre um único assunto.
4. **Perguntar antes de gerar** — a Fase 1 percorre o questionário (ver
   [references/deteccao-e-questionarios.md](references/deteccao-e-questionarios.md)):
   em **greenfield**, rodadas completas; em **brownfield**, **só incertezas**. Rodada 7
   (confirmação) é sempre obrigatória. Não execute `scaffold.sh` antes dela.
5. **Não inventar** — em greenfield, nada é assumido. Em brownfield, use detecção com
   critério de **certeza** (ver referência): só pergunte o que for **incerto**; o que for
   **certo** registre com citação de evidência, sem pergunta redundante.

## Workflow

Copie o checklist e atualize o progresso a cada fase:

```
Progresso SDD:
- [ ] Fase 0: Detectar greenfield vs brownfield (+ relatório se brownfield)
- [ ] Fase 1: Rodadas de clarificação (7 rodadas — ver questionário)
  - [ ] Rodada 1: Produto e visão
  - [ ] Rodada 2: Stack e infraestrutura
  - [ ] Rodada 3: Arquitetura e convenções
  - [ ] Rodada 4: Segurança, compliance e restrições
  - [ ] Rodada 5: Qualidade, hooks e fluxo de trabalho
  - [ ] Rodada 6: Skills, constituição e adoção
  - [ ] Rodada 7: Confirmação final do resumo
- [ ] Fase 2: Criar a árvore de pastas (scaffold) — somente após Fase 1
- [ ] Fase 3: Gerar o PRD (.spec/prd.md)
- [ ] Fase 4: Gerar AGENTS.md (raiz + constituição)
- [ ] Fase 5: Gerar skills de domínio e de tecnologia
- [ ] Fase 6: Gerar e registrar o hook
- [ ] Fase 7: Resumo + commit sugerido
```

### Fase 0 — Detectar o tipo de projeto

Inspecione o diretório com as ferramentas de leitura/busca (não suponha) e classifique:

- **Greenfield** — sem código de aplicação relevante (só `README`/git inicial).
- **Brownfield** — há código, manifestos de dependência (`package.json`,
  `composer.json`, `pyproject.toml`, `go.mod`, `pom.xml`, `Gemfile`) ou histórico Git
  significativo.

Antes de perguntar qualquer coisa, colete os sinais já presentes no repositório. O
mapeamento está em
[references/deteccao-e-questionarios.md](references/deteccao-e-questionarios.md).
Verifique também se já existe `.spec/` ou `.agents/` — nunca sobrescreva sem
confirmação explícita.

**Brownfield — obrigatório:** publique um **relatório de detecção** (sinal → valor →
arquivo fonte → **certeza: alta/baixa**) antes da Fase 1. Itens de **certeza alta** não
geram pergunta; itens de **certeza baixa** entram no questionário da rodada pertinente.

### Fase 1 — Rodadas de clarificação (obrigatório)

**Leia na íntegra** [references/deteccao-e-questionarios.md](references/deteccao-e-questionarios.md)
antes da primeira pergunta. Esta fase **bloqueia** as Fases 2–6 até conclusão.

#### Greenfield — regras

1. **Sete rodadas**, uma mensagem por rodada, tema na ordem do questionário.
2. **Mínimo de 8 perguntas substantivas** por rodada. Use `AskQuestion` quando houver
   alternativas finitas.
3. **Não crie arquivos** nem rascunhe PRD/constituição durante esta fase.
4. **Gate por rodada:** itens ★ exigem resposta antes da próxima rodada.
5. **Rodada 7:** resumo estruturado + confirmação explícita antes do scaffold.

#### Brownfield — regras (perguntar só na incerteza)

1. Percorra o questionário das Rodadas 1–6 e classifique cada item ★ como **certo**
   (evidência unívoca no repo) ou **incerto** (ambíguo, ausente ou conflitante).
2. **Pergunte apenas itens incertos** — agrupe por rodada/tema em uma ou mais mensagens.
   Rodada sem incertezas ★ pode ser **dispensada** (registre "certo por detecção" nas
   notas, com citação).
3. **Não repita** pergunta sobre o que já está **certo** no relatório de detecção —
   exceto **Dockerfile** e **testes unitários**, que são **sempre perguntados** (detecção
   só contextualiza; ver referência).
4. Itens ★ **incertos** bloqueiam o avanço até resposta. Itens ★ **certos** não exigem
   confirmação pergunta a pergunta.
5. **Rodada 7 (sempre):** resumo estruturado com **certos** (evidência) e **respondidos**
   (perguntas) + confirmação explícita antes do scaffold.
6. **Não crie arquivos** antes da Rodada 7.

Se após a Rodada 7 restar lacuna **não essencial**, use `[NECESSITA CLARIFICAÇÃO]` no
PRD. **Nunca** trate item **incerto** como certo nem preencha ★ por suposição.

### Fase 2 — Criar a árvore de pastas

Execute o script determinístico. Ele cria pastas e arquivos vazios de forma
idempotente (nunca sobrescreve conteúdo existente). Passe uma pasta por tecnologia
confirmada na Fase 1. Derive `SKILL_DIR` a partir do path absoluto deste SKILL.md
(que você já leu):

```bash
SKILL_DIR="<diretório absoluto deste SKILL.md>"
bash "$SKILL_DIR/scripts/scaffold.sh" <stack1> [stack2 ...]
```

Exemplos: `scaffold.sh laravel react` ou `scaffold.sh` (sem argumentos cria apenas
`tecnologias/` vazia). Rode na raiz do projeto-alvo.

### Fases 3 a 6 — Gerar conteúdo a partir dos assets

Os modelos ficam em `assets/`. **Leia cada modelo, preencha com o contexto real da
Fase 1 e escreva o arquivo final** — nunca copie placeholders literais (`<...>`).

| Fase | Arquivo gerado | Modelo base |
|------|----------------|-------------|
| 3 | `.spec/prd.md` | [assets/prd.template.md](assets/prd.template.md) |
| 4 | `AGENTS.md` (raiz) | [assets/root-agents.template.md](assets/root-agents.template.md) |
| 4 | `CLAUDE.md` (raiz) | [assets/claude.md.template](assets/claude.md.template) |
| 4 | `.agents/rules/AGENTS.md` | [assets/agents.template.md](assets/agents.template.md) |
| 4 | `.claude/rules/constitution.md` | [assets/claude-rules-constitution.template.md](assets/claude-rules-constitution.template.md) |
| 4 | `.claude/settings.json` | [assets/claude-settings.template.json](assets/claude-settings.template.json) |
| 5 | `.agents/skills/<dominio>/SKILL.md` e `.agents/skills/tecnologias/<stack>/SKILL.md` | [assets/skill.template.md](assets/skill.template.md) |
| 6 | `.agents/hooks/pre-commit.sh` | [assets/pre-commit.sh](assets/pre-commit.sh) |

Diretrizes de conteúdo por arquivo:

- **PRD** — preencha todas as seções do modelo (Objetivo/Problema, Escopo dentro/fora,
  Personas, Histórias de usuário, Stack, Restrições, RF, RNF, ADRs, Questões em aberto).
  Os RF devem usar **notação EARS** (ubíquo, evento, estado, indesejado, opcional).
  Específico o suficiente para a IA não inferir nada crítico; conciso o suficiente para
  o time manter. Onde faltar dado essencial, use `[NECESSITA CLARIFICAÇÃO: pergunta]`.
- **AGENTS.md (raiz)** — ponteiro curto para agentes genéricos (Cursor, Codex, Copilot,
  Windsurf, Gemini…). Redireciona para `.agents/rules/AGENTS.md` e para as skills.
  **Sem a raiz, a constituição em `.agents/rules/` pode não ser carregada.**
- **CLAUDE.md (raiz)** — entry para Claude Code. Mantê-lo abaixo de 200 linhas;
  inclua comandos de build/lint/test, indexe as skills e referencie a constituição em
  `.agents/rules/AGENTS.md`. **Não duplique** o conteúdo da constituição aqui — apenas
  referencie. Preencha a partir de [assets/claude.md.template](assets/claude.md.template).
- **AGENTS.md (constituição)** — conteúdo completo e conciso (1–2 páginas): linguagem
  e tom, escopo de execução, gerenciador de pacotes, restrições, padrões de código e
  conduta em ambiguidade. As regras invariantes do projeto são, na prática, afirmações
  EARS **ubíquas** ("O projeto DEVE ...") — escreva-as assim para que sejam
  inequívocas. Use os valores confirmados na Fase 1.
- **`.claude/rules/constitution.md`** — regra sempre ativa no Claude Code; re-injetada
  automaticamente no compaction. Contém apenas uma referência à constituição completa em
  `.agents/rules/AGENTS.md` — sem duplicar conteúdo.
- **`.claude/settings.json`** — hooks e permissões no formato Claude Code. Preencha
  somente os blocos necessários; não defina allow/deny sem justificativa.
- **Skills** — cada `SKILL.md` segue o padrão oficial: frontmatter com `name` e
  `description` (a `description` carrega as palavras-gatilho e o "quando usar"), escopo
  estreito, regras acionáveis **com exemplo de código**, anti-padrões e referências.
  Gere as skills de tecnologia com idioms e anti-padrões reais da stack confirmada.
  A anatomia detalhada de uma boa skill está em
  [references/anatomia-de-skill.md](references/anatomia-de-skill.md).
- **Hook** — determinístico (Bash), sem IA; adapte lint/types ao gerenciador e à stack.
  Inclua passo de **testes unitários** no hook somente se a Fase 1 confirmou sim (ver
  efeito das respostas em
  [references/deteccao-e-questionarios.md](references/deteccao-e-questionarios.md)).
- **Dockerfile e testes unitários** — decisões ★ **sempre perguntadas** na Fase 1
  (Rodadas 2 e 5); propagar para PRD, constituição, skills e hook conforme a tabela de
  efeitos na referência. Não gerar `Dockerfile` neste fluxo salvo pedido explícito.

### Fase 6 — Registrar o hook

Criar `pre-commit.sh` não o ativa sozinho. Registre-o em um dos mecanismos do
projeto e informe ao usuário qual foi adotado:

- **Git hook nativo** — referencie o script em `.git/hooks/pre-commit` (ou via
  `core.hooksPath`).
- **Gerenciador de hooks** — husky/lefthook (JS/TS) ou pre-commit (Python).
- **Cursor hooks** — registre em `.cursor/hooks.json` (use a skill `create-hook`).

O modelo entrega o hook em modo seguro (não bloqueia commits enquanto os comandos não
forem preenchidos). Só passe a bloquear (`exit 1`) após adaptar os comandos reais.

### Fase 7 — Resumo e commit

1. Liste os arquivos criados e o que cada um cobre.
2. Aponte lacunas para o time preencher (ex.: skills de tecnologia ainda genéricas, hook
   ainda não registrado).
3. **Sugira** o commit (não execute sem o usuário pedir):

```bash
git add AGENTS.md CLAUDE.md .spec/ .agents/ .claude/
git commit -m "chore: estrutura SDD inicial"
```

## Regras de segurança

- Nunca sobrescreva `AGENTS.md`, `CLAUDE.md`, `.spec/`, `.agents/`, `.claude/` ou
  qualquer arquivo existente sem confirmação explícita; o script é idempotente e
  preserva conteúdo.
- Não execute a aplicação, builds ou testes para "validar" o setup, salvo solicitação
  explícita.
- Não adicione dependências sem justificativa técnica e confirmação.
- Em ambiguidade técnica, interrompa e apresente alternativas numeradas.
- Em **greenfield**, não condense a Fase 1 em poucas perguntas; o questionário define o
  mínimo. Em **brownfield**, não inflacione com perguntas sobre o que já está certo.
