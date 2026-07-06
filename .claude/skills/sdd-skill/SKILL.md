---
name: sdd-skill
description: >-
  Cria ou melhora uma skill de projeto em .agents/skills/ (domínio ou tecnologia), no
  contexto do projeto aberto — nunca as skills globais de ~/.cursor/skills/. Detecta se
  já existe uma skill relacionada e confirma com o usuário criar nova vs. editar, faz
  perguntas de clarificação, gera a skill completa e a registra na constituição do
  .agents/. Use quando o usuário invocar /sdd-skill, ou pedir para criar, editar,
  melhorar ou atualizar uma skill/SKILL.md do projeto, ou padrões de domínio/tecnologia.
  Palavras-gatilho: "criar skill", "editar skill", "melhorar skill do projeto",
  "skill de domínio", "skill de tecnologia". NÃO use para configurar a estrutura SDD
  inicial (use sdd-setup), nem para specs de feature (use sdd-spec / sdd-exec).
---

# /sdd-skill — Criar ou melhorar uma skill de projeto

Crie uma skill nova ou melhore uma existente em `.agents/skills/` do **projeto aberto**,
de acordo com a solicitação e o contexto do projeto, e registre-a na constituição. Esta
skill **não opera sobre as skills globais** (`~/.cursor/skills/`) — apenas sobre as
skills versionadas dentro do projeto-alvo. Toda interação e conteúdo em **pt-BR**.

```
projeto/
├── .agents/                        # CANONICAL — fonte única de skills
│   ├── rules/
│   │   └── AGENTS.md               # constituição: índice de skills (registro aqui)
│   └── skills/
│       ├── <dominio>/SKILL.md      # skill de domínio
│       └── tecnologias/
│           └── <stack>/SKILL.md    # skill de tecnologia
└── .claude/
    └── skills -> ../.agents/skills # symlink — Claude Code lê daqui automaticamente
```

> Skills vivem **somente** em `.agents/skills/`. O symlink `.claude/skills →
> ../.agents/skills` garante que Claude Code também as encontre para dynamic loading,
> sem duplicar conteúdo. Não crie skills diretamente em `.claude/skills/`.

Princípios:

- **Confirmar antes de agir** — nunca decida sozinho entre criar e editar quando houver
  candidata; mencione a skill existente e pergunte.
- **Não inventar** — analise o contexto e faça perguntas de clarificação antes de gerar.
- **Escopo estreito** — uma skill cobre um único assunto, com regras acionáveis e exemplos.

## Workflow

Copie o checklist e atualize o progresso a cada fase:

```
Progresso /sdd-skill:
- [ ] Fase 1: Confirmar estrutura SDD do projeto
- [ ] Fase 2: Detectar nova vs. existente e confirmar com o usuário
- [ ] Fase 3: Analisar solicitação + contexto e perguntar lacunas
- [ ] Fase 4: Criar (script) ou editar a skill — conteúdo completo
- [ ] Fase 5: Registrar a skill na constituição (.agents/rules/AGENTS.md)
- [ ] Fase 6: Autorrevisão (anatomia) + resumo + commit sugerido
```

### Fase 1 — Confirmar estrutura SDD

Confirme que existe `.agents/` na raiz do projeto-alvo. Se não existir, avise que o
projeto não tem estrutura SDD e ofereça rodar a skill `sdd-setup` antes. Não crie
`.agents/` aqui.

Verifique também se `.claude/skills` existe como symlink para `../.agents/skills`. Se
não existir (projeto configurado antes desta convenção), informe ao usuário ao final
que pode criá-lo com:

```bash
ln -s "../.agents/skills" ".claude/skills"
```

### Fase 2 — Detectar nova vs. existente e confirmar

1. Liste as skills do projeto (`.agents/skills/**/SKILL.md`, incluindo `tecnologias/`) e
   leia `name` + `description` de cada uma.
2. Case a solicitação por **assunto/gatilho**, não por nome literal, seguindo
   [references/fluxo-e-anatomia.md](references/fluxo-e-anatomia.md).
3. **Confirme com o usuário** (múltipla escolha):
   - **Candidata encontrada** → mencione a skill (caminho + uma linha da `description`) e
     pergunte se deve **melhorá-la** ou **criar uma nova**.
   - **Nenhuma candidata** → confirme criar **nova** e pergunte se é de **domínio** ou
     **tecnologia**.

Não avance sem a confirmação.

### Fase 3 — Analisar e perguntar lacunas

Reúna contexto real antes de gerar (não suponha): leia `.spec/prd.md`, a skill-alvo (se
edição), skills relacionadas e o código/manifestos pertinentes. Em seguida, gere de 3 a 6
**perguntas de clarificação** direcionadas (múltipla escolha quando possível), usando o
banco de perguntas de [references/fluxo-e-anatomia.md](references/fluxo-e-anatomia.md).
Só prossiga com as respostas essenciais resolvidas.

### Fase 4 — Criar ou editar a skill

**Caminho A — Skill nova.** Execute o script determinístico (idempotente; falha se já
existir, sinalizando edição). Derive `SKILL_DIR` do path absoluto deste SKILL.md (que você
já leu) e use `--tech` para skill de tecnologia:

```bash
SKILL_DIR="<diretório absoluto deste SKILL.md>"
bash "$SKILL_DIR/scripts/new-skill.sh" "<nome-kebab>" [--tech]
```

Depois, preencha o `SKILL.md` gerado (a partir de
[assets/skill.template.md](assets/skill.template.md)) com o contexto real e as respostas
da Fase 3, seguindo a anatomia descrita na referência: `description` com gatilhos, escopo
estreito, regras acionáveis **com exemplo de código**, anti-padrões com o motivo e
referências.

**Caminho B — Skill existente.** Leia o `SKILL.md` atual e **melhore-o** conforme a
solicitação e o contexto, preservando o que já funciona. Atualize a `description` se o
escopo/gatilhos mudaram, adicione/ajuste regras e anti-padrões com exemplos reais, e mova
detalhe extenso para um arquivo de referência (um nível) se passar de ~500 linhas. Não
sobrescreva conteúdo válido sem necessidade.

### Fase 5 — Registrar a skill na constituição

Registre a skill em `.agents/rules/AGENTS.md` de forma idempotente (índice "Skills do
projeto"), conforme [references/fluxo-e-anatomia.md](references/fluxo-e-anatomia.md):
adicione **uma entrada** (caminho + uma linha) ou atualize a existente, sem duplicar e
sem tocar em outras seções da constituição.

### Fase 6 — Autorrevisão, resumo e commit

1. Percorra o **checklist de qualidade** da referência (description, escopo estreito,
   exemplos, terminologia consistente, < 500 linhas, registro na constituição).
2. Resuma o que foi criado/alterado, o caminho da skill e o registro feito.
3. Confirme que o symlink `.claude/skills` aponta para `../.agents/skills` (a skill
   nova fica visível ao Claude Code automaticamente; nenhum arquivo adicional criado).
4. **Sugira** o commit (não execute sem o usuário pedir):

```bash
git add .agents/
git commit -m "feat(skill): <nome> — <resumo curto>"
```

## Regras de segurança

- Opere **somente** sobre as skills do projeto (`.agents/skills/`); nunca sobre as skills
  globais (`~/.cursor/skills/` ou `~/.claude/skills/`).
- **Não crie** skills diretamente em `.claude/skills/` — o symlink delega para
  `.agents/skills/`; criar lá seria criar fora da fonte canônica.
- Nunca decida entre criar e editar por suposição quando houver candidata — confirme.
- O script nunca sobrescreve um `SKILL.md` existente (falha com `exit 3`); edição é feita
  pelo Caminho B.
- No registro, altere apenas o índice de skills da constituição; não toque em `prd.md`,
  specs ou outras seções.
- Não execute a aplicação, builds, lint ou testes para "validar", salvo solicitação
  explícita.
- Em ambiguidade técnica, interrompa e apresente alternativas numeradas.
