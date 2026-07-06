---
name: sdd-analysis
description: >-
  Analisa em profundidade o repositório, PRD, specs, skills, documentação e MCPs
  disponíveis para responder consultas do usuário com relatório completo e evidências.
  Use quando o usuário invocar /sdd-analysis, ou pedir análise profunda, diagnóstico,
  investigação, auditoria read-only, impacto, arquitetura, coerência ou entendimento
  do projeto sem alterar arquivos. Palavras-gatilho: "analisar", "investigar",
  "diagnosticar", "mapear", "entender como funciona", "qual o impacto de",
  "está alinhado com o PRD". NÃO use para editar PRD/skills (sdd-enhance), criar spec
  (sdd-spec), implementar (sdd-exec), setup SDD (sdd-setup) nem criar skill de projeto
  (sdd-skill). Papel exclusivamente analítico — somente leitura.
---

# /sdd-analysis — Análise profunda read-only

Responda a uma **consulta analítica** do usuário cruzando evidências do **código real**,
**PRD**, **specs**, **skills**, **constituição**, **documentação** e **MCPs** (quando
necessário). Produza um **relatório completo, assertivo e rastreável** — sem editar,
criar ou apagar arquivos.

```
Entrada:  /sdd-analysis <pergunta ou tema>
Saída:    relatório estruturado + evidências + lacunas + próximo passo sugerido
Modo:     somente leitura (zero mutação no repositório)
```

## Fronteiras com outras skills SDD

| Skill | Quando usar em vez de /sdd-analysis |
|-------|-------------------------------------|
| `sdd-enhance` | Usuário quer **atualizar** PRD/skills com base no código |
| `sdd-spec` | Usuário quer **escrever** uma nova spec de feature |
| `sdd-exec` | Usuário quer **implementar** uma spec existente |
| `sdd-setup` | Projeto **não tem** estrutura SDD e precisa ser criada |
| `sdd-skill` | Usuário quer **criar/editar** uma skill de projeto |

Se a análise concluir que falta especificação formal de uma feature, **sugira**
`/sdd-spec` no fechamento — não escreva a spec neste fluxo.

## Princípios

- **Evidência antes de opinião** — cite PRD, specs, código, configs e saídas de MCP.
- **Profundidade proporcional** — explore até responder com confiança; declare lacunas.
- **Somente leitura** — proibido editar arquivos, commitar, rodar builds ou implementar.
- **Perguntar só na incerteza** — quando evidências conflitam ou faltam dados essenciais.
- **Resposta assertiva** — conclusão clara no topo; detalhes e matriz de evidências abaixo.
- **MCPs sob demanda** — consulte MCPs quando a pergunta exigir dados externos ou live
  (schema de banco, docs de API, tickets, métricas). Leia o schema da ferramenta antes.

## Workflow

Copie o checklist e atualize o progresso:

```
Progresso /sdd-analysis:
- [ ] Fase 0: Interpretar a consulta e critérios de sucesso
- [ ] Fase 1: Definir escopo (raiz(es), profundidade, fontes aplicáveis)
- [ ] Fase 2: Inventário de fontes (SDD, docs, código, MCPs)
- [ ] Fase 3: Varredura estrutural (scan-project.sh)
- [ ] Fase 4: Leitura dirigida profunda
- [ ] Fase 5: Consultas externas via MCP (se necessário)
- [ ] Fase 6: Síntese — matriz de evidências e conclusões
- [ ] Fase 7: Relatório final + lacunas + próximo passo sugerido
```

### Fase 0 — Interpretar a consulta

1. Extraia da mensagem do usuário:
   - **Pergunta central** (o que precisa ser respondido).
   - **Tipo** — arquitetura, impacto, coerência PRD↔código, fluxo, risco, comparativo,
     viabilidade, diagnóstico de bug (estático), mapeamento de domínio, etc.
   - **Critério de sucesso** — o que tornaria a resposta "completa e acertiva".
2. Reformule internamente em uma frase objetiva antes de explorar.
3. Se a pergunta for ambígua, use `AskQuestion` **uma vez** com opções numeradas (A/B/C).

Leia [references/mapa-de-fontes.md](references/mapa-de-fontes.md) antes da Fase 1.

### Fase 1 — Definir escopo

| Cenário | Tratamento |
|---------|------------|
| Repositório único | `ROOT` = projeto aberto no Cursor |
| Monorepo | Analisar pacotes citados ou todos os relevantes à pergunta |
| Multi-path | Um ciclo de análise por raiz informada |
| Sem `.spec/` | Avisar; analise código + docs; sugira `sdd-setup` se fizer sentido |

Defina **profundidade**: superficial (visão geral), padrão (código + SDD), profunda
(fluxos end-to-end, specs relacionadas, MCPs, configs).

### Fase 2 — Inventário de fontes

Por raiz, liste o que existe e o que será consultado (checklist em
[mapa-de-fontes.md](references/mapa-de-fontes.md)):

**Entry points:**
- `AGENTS.md` (raiz) — agentes genéricos
- `CLAUDE.md` (raiz) — Claude Code

**Especificações:**
- `.spec/prd.md`, `.spec/specs/*.md`

**Regras e skills canônicas:**
- `.agents/rules/AGENTS.md` (constituição)
- `.agents/skills/**/SKILL.md` (fonte única de skills)

**Camada Claude Code (verificar coerência):**
- `.claude/rules/constitution.md`
- `.claude/settings.json`
- `.claude/skills` — deve ser symlink para `../.agents/skills`

**Outros:**
- Manifestos, configs, pastas de código relevantes à pergunta
- `README`, `docs/`, ADRs embarcadas
- MCPs habilitados no workspace (pastas `mcps/<server>/`)

### Fase 3 — Varredura estrutural

Por raiz, execute (somente leitura):

```bash
SKILL_DIR="<diretório absoluto deste SKILL.md>"
bash "$SKILL_DIR/scripts/scan-project.sh" "<caminho-raiz>" [--max-depth 4]
```

Use a saída como mapa; **não** substitui leitura de conteúdo.

### Fase 4 — Leitura dirigida profunda

Priorize fontes conforme o **tipo de consulta** (tabela em
[mapa-de-fontes.md](references/mapa-de-fontes.md)):

1. Documentação normativa (PRD, specs, skills, constituição).
2. Código e configs que implementam ou contradizem a norma.
3. Documentação auxiliar (`docs/`, comentários de arquitetura, migrations).
4. Histórico git **somente leitura** (`git log`, `git blame`) se a pergunta envolver
   evolução ou regressão — sem checkout destrutivo.

Registre **citações** com path e trecho (code citation quando possível).

### Fase 5 — MCPs (condicional)

Consulte MCPs quando a pergunta exigir dados **fora do repositório** ou **live**:

- Schema/consulta de banco → MCP postgres/sqlserver do projeto
- Documentação de biblioteca → context7 ou firecrawl
- Estado de issues/PRs → azure-devops, github (se disponível)
- UI em runtime → browser MCP (somente se usuário pedir evidência visual)

**Obrigatório:** ler descriptor/schema da ferramenta MCP antes de chamar.

Roteiro completo: [references/mcps-e-dados-externos.md](references/mcps-e-dados-externos.md).

Se MCP falhar (auth, indisponível), declare a limitação no relatório — não simule dados.

### Fase 6 — Síntese

Monte internamente:

1. **Matriz de evidências** — afirmação × fonte × confiança (Alta/Média/Baixa).
2. **Conflitos** — PRD vs código vs spec vs skill; classifique como drift, legado ou bug documental.
3. **Lacunas** — o que não foi possível verificar e por quê.
4. **Conclusão** — resposta direta à pergunta da Fase 0.

Template detalhado: [references/relatorio-de-analise.md](references/relatorio-de-analise.md).

### Fase 7 — Relatório final

Entregue ao usuário seguindo o template de
[relatorio-de-analise.md](references/relatorio-de-analise.md). Em resumo:

1. **Resposta direta** (1–3 parágrafos assertivos).
2. **Evidências** (citações, tabela ou matriz).
3. **Riscos / trade-offs** (se aplicável).
4. **Lacunas e incertezas** (honestas, sem inventar).
5. **Próximo passo sugerido** — escolha **um** encaminhamento quando couber:
   - `/sdd-spec <descrição>` — falta spec formal de feature
   - `/sdd-enhance` — drift PRD/skills vs código
   - `/sdd-exec <ref>` — spec pronta para implementar
   - `/sdd-skill` — falta skill de domínio/tecnologia
   - Nenhum — consulta respondida; nada a executar

**Não** execute commits, edits nem skills downstream sem pedido explícito.

## Referências

| Arquivo | Uso |
|---------|-----|
| [mapa-de-fontes.md](references/mapa-de-fontes.md) | Priorização de fontes por tipo de consulta |
| [relatorio-de-analise.md](references/relatorio-de-analise.md) | Template do relatório final |
| [mcps-e-dados-externos.md](references/mcps-e-dados-externos.md) | Quando e como usar MCPs |

## Regras de segurança

- **Proibido:** editar, criar ou apagar arquivos; commits; implementar código; rodar
  aplicação, build, lint ou testes (salvo pedido explícito do usuário **fora** desta skill).
- **Permitido:** leitura de arquivos, grep/search semântico, `git log`/`git diff` read-only,
  scripts de scan read-only, chamadas MCP de consulta.
- Não altere skills globais (`~/.cursor/skills/`) nem `.spec/specs/` neste fluxo.
- Em ambiguidade técnica não resolvível por evidência, interrompa e apresente alternativas
  numeradas (A, B, C) — não escolha pelo usuário.
- Se a consulta pedir explicitamente "corrigir" ou "atualizar", avise que isso está fora do
  escopo analítico e indique a skill adequada (`sdd-enhance`, `sdd-spec`, etc.).
