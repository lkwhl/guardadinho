# Spec 028 — Tela "Arquivo" para regras, fontes e dívidas inativas ou quitadas

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia.

| Campo | Valor |
|-------|-------|
| ID | 028 |
| Slug | `arquivo-inativos` |
| Status | Concluída |
| Criada em | 2026-09-28 |
| Atualizada em | 2026-09-28 |
| Responsável | Usuário (dono do produto) |

## Objetivo

Tirar das telas de Regras recorrentes, Fontes de renda e Dívidas tudo que o usuário já
inativou (ou que já foi quitado), concentrando esses registros numa tela própria
"Arquivo" — para que as listas principais mostrem só o que ainda pesa no planejamento.

## Contexto

Desde a ADR-009/ADR-038 do PRD, regras, fontes e dívidas nunca são excluídas — só
desativadas pelo switch "Ativa". Com o tempo, as tabelas principais acumulam linhas
inativas misturadas às ativas. Dívidas quitadas (todas as parcelas pagas, derivado por
`transactions`, ADR-037) também continuam listadas como se fossem pendência.

## Escopo

**Dentro do escopo**
- Telas `/regras`, `/fontes-renda` e `/dividas` passam a listar só registros ativos;
  em `/dividas`, também só as não quitadas.
- Nova tela `/arquivo` (item de menu "Arquivo") com três seções: regras inativas,
  fontes inativas, dívidas inativas ou quitadas.
- Reativação direta a partir do Arquivo (mesmo switch "Ativa" já existente).

**Fora do escopo**
- Exclusão definitiva (continua vetada — ADR-009/ADR-038).
- Coluna nova `arquivado` no banco (decisão do usuário: inativo = arquivado).
- Edição de campos a partir do Arquivo — para editar, reative e use a tela original.

## Histórias de usuário

- **HU01** — Como usuário, quero que regras/fontes/dívidas inativas saiam das telas
  principais, para ver só o que ainda está em uso.
- **HU02** — Como usuário, quero uma tela "Arquivo" com tudo que inativei ou quitei,
  para consultar e reativar quando precisar.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário autenticado | Inativa/reativa registros e consulta o Arquivo |

## Requisitos Funcionais (EARS)

- **RF01** (HU01) — O sistema DEVE listar em `/regras` e `/fontes-renda` somente
  registros com `ativo = true`. _(ubíquo)_
- **RF02** (HU01) — O sistema DEVE listar em `/dividas` somente dívidas com
  `ativo = true` e não quitadas. _(ubíquo)_
- **RF03** (HU02) — O sistema DEVE exibir em `/arquivo` toda regra e fonte com
  `ativo = false`, e toda dívida com `ativo = false` ou quitada. _(ubíquo)_
- **RF04** (HU02) — QUANDO o usuário reativar um registro no Arquivo, o sistema DEVE
  removê-lo do Arquivo e voltar a exibi-lo na tela original. _(evento)_
- **RF05** (HU01) — QUANDO o usuário desativar um registro na tela original, o
  sistema DEVE removê-lo da lista e passar a exibi-lo no Arquivo. _(evento)_
- **RF06** (HU02) — ENQUANTO uma dívida estiver quitada, o sistema DEVE exibi-la no
  Arquivo com o status "Quitada", sem controle de reativação. _(estado)_

## Requisitos Não-Funcionais

- **RNF01** — Nenhuma alteração de schema no Supabase.
- **RNF02** — O Arquivo reutiliza as queries/hooks existentes (`/api/regras`,
  `/api/fontes-renda`, `/api/dividas`) — zero endpoint novo.

## Design técnico

Filtro no client (as listas já chegam completas pelos hooks existentes) nas três
páginas; página `/arquivo` consome os mesmos três hooks e filtra o complemento.
Reativação usa as mutations `PATCH` já existentes, com o mesmo payload do switch
das tabelas. Item "Arquivo" na sidebar.

### Contratos (API / dados)

Nenhum contrato muda. Filtros:
- regras/fontes: `ativo`
- dívidas: `ativo && !quitada` (tela) / `!ativo || quitada` (Arquivo)

### Integrações externas

Nenhuma.

## Dependências

- Specs 003 (regras/fontes), 009 (dívidas), 023 (`quitada` derivada em `/api/dividas`).

## Decisões técnicas (ADRs)

### ADR-001 — "Arquivado" é derivado de `ativo`/`quitada`, sem coluna nova (atende: RF01–RF06)
- **Contexto:** era possível criar uma flag `arquivado` independente de `ativo`.
- **Decisão:** inativo = arquivado; dívida quitada = arquivada. Sem coluna nova.
- **Motivo:** decisão do usuário; evita `ALTER TABLE` manual e uma segunda fonte de
  verdade sobre "está em uso". Alternativa (flag separada) permitiria inativo-mas-
  visível, sem caso de uso hoje.
- **Consequências:** não há como manter um registro inativo visível na tela original.

### ADR-002 — Filtro no client, sem parâmetro no endpoint (atende: RNF02)
- **Contexto:** os endpoints poderiam ganhar `?ativo=`.
- **Decisão:** as páginas filtram o array já carregado.
- **Motivo:** volume baixo (RNF01 do PRD); um único cache do TanStack Query serve
  tela original e Arquivo, e a reativação invalida os dois de uma vez.
- **Consequências:** o Arquivo baixa também os registros ativos — irrelevante no volume.

## Riscos e trade-offs

- Usuário desativa por engano e "some" a linha → mitigação: o item Arquivo fica no
  menu principal, a um clique.

## Critérios de aceitação

- [x] (RF01) `/regras` e `/fontes-renda` DEVEM exibir só registros ativos.
- [x] (RF02) `/dividas` DEVE exibir só dívidas ativas e não quitadas.
- [x] (RF03) `/arquivo` DEVE exibir inativos e dívidas quitadas, em três seções.
- [x] (RF04) QUANDO reativado no Arquivo, o registro DEVE sumir dali e reaparecer na tela original.
- [x] (RF05) QUANDO desativado na tela original, o registro DEVE sumir dali e aparecer no Arquivo.
- [x] (RF06) Dívida quitada DEVE aparecer com badge "Quitada" e sem switch.

## Plano de implementação

1. Filtrar as três páginas.
2. Criar `/arquivo` com três seções e reativação.
3. Adicionar item na sidebar.

## Skills relacionadas

- `.agents/skills/arquitetura/` — página nova em `app/(dashboard)`, sem endpoint.
- `.agents/skills/tecnologias/tanstack/` — reuso de cache e invalidação.

## Checklist de autorrevisão da spec

- [x] Nenhum marcador `[NECESSITA CLARIFICAÇÃO]` pendente.
- [x] Todo RF é observável, testável e usa um padrão EARS.
- [x] Todo RF rastreia a uma história de usuário; todo critério rastreia a um RF.
- [x] "Fora do escopo" está preenchido.
- [x] RNF são mensuráveis (sem termos vagos).
- [x] Critérios de aceitação são verificáveis.
- [x] Toda ADR tem motivo e alternativas descartadas.
- [x] A spec não contém código de produção (descreve o quê/porquê, não o como).
- [x] Sem complexidade não justificada (sem "pode vir a precisar").
