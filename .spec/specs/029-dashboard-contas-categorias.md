# Spec 029 — Aba "Contas": ranking das contas mais caras e pizza por categoria

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia.

| Campo | Valor |
|-------|-------|
| ID | 029 |
| Slug | `dashboard-contas-categorias` |
| Status | Concluída |
| Criada em | 2026-09-28 |
| Atualizada em | 2026-09-28 |
| Responsável | Usuário (dono do produto) |

## Objetivo

Mostrar, no Dashboard, quais contas individuais (cada regra recorrente e cada dívida)
mais custam no mês atual e como o gasto do mês se distribui por categoria — numa
visão mais direta que a composição empilhada mês a mês já existente.

## Contexto

O Dashboard (spec 007/008) mostra composição por categoria como barras empilhadas de
12 meses (percentual), útil para tendência mas ruim para responder "o que pesa mais
agora?". Não existe nenhuma visão por conta individual — só por categoria.

## Escopo

**Dentro do escopo**
- Nova aba "Contas" no Dashboard (padrão de abas da ADR-050).
- Ranking horizontal das contas do mês atual (regras + dívidas), maior → menor.
- Gráfico de pizza (donut) da despesa do mês atual por categoria, com legenda e %.

**Fora do escopo**
- Seletor de mês (fixo no mês atual, como o restante do Dashboard — ADR-071).
- Média de vários meses.
- Alterar a composição empilhada existente na aba "Categorias & dívidas".

## Histórias de usuário

- **HU01** — Como usuário, quero ver quais contas individuais mais custam no mês, para
  saber onde atacar primeiro.
- **HU02** — Como usuário, quero ver a fatia de cada categoria no mês numa pizza, para
  entender a distribuição de um relance.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário autenticado | Consulta a aba |

## Requisitos Funcionais (EARS)

- **RF01** (HU01) — O sistema DEVE listar, para o mês atual, o total de despesa por
  conta individual (regra recorrente ou dívida de origem), ordenado do maior para o
  menor. _(ubíquo)_
- **RF02** (HU01) — O sistema DEVE considerar transações pagas e projetadas do mês no
  total de cada conta. _(ubíquo)_
- **RF03** (HU02) — O sistema DEVE exibir a despesa do mês atual por categoria como
  pizza, com legenda mostrando nome e percentual. _(ubíquo)_
- **RF04** (HU02) — SE houver mais de 6 categorias, ENTÃO o sistema DEVE agrupar as
  menores como "Outras", mantendo no máximo 6 fatias. _(indesejado)_
- **RF05** (HU01) — SE o mês atual não tiver despesa materializada, ENTÃO o sistema
  DEVE exibir mensagem orientando a gerar a projeção. _(indesejado)_

## Requisitos Não-Funcionais

- **RNF01** — Sem consulta nova ao banco: os dados vêm do mesmo `GET /api/projecao`
  (ADR-029/ADR-076 do PRD).
- **RNF02** — Paleta categórica validada (6 tons, separação CVD ΔE ≥ 8 nos pares
  adjacentes) — validada com o script da skill `dataviz`.

## Design técnico

`buscarResumoMensal` passa a devolver `despesas_por_conta` por mês (mesma passada em
memória que já calcula `despesas_por_categoria`), nomeando pela regra ou dívida de
origem. Dois componentes Recharts novos: barra horizontal (ranking) e `PieChart`
(donut) com legenda; nova aba no `DashboardPage`.

### Contratos (API / dados)

`SaldoMensal` ganha:

```
despesas_por_conta: { origem_id, origem_tipo: "regra" | "divida" | "avulsa", nome, valor }[]
```

Despesa sem regra nem dívida (`origem_tipo = "avulsa"`) é nomeada pela categoria.

### Integrações externas

Nenhuma.

## Dependências

- Specs 005/007/008 (resumo mensal e Recharts), 009 (dívidas).

## Decisões técnicas (ADRs)

### ADR-001 — Ranking por conta calculado em `buscarResumoMensal`, sem endpoint novo (atende: RF01, RNF01)
- **Contexto:** poderia ser um endpoint `/api/dashboard/contas`.
- **Decisão:** estender `SaldoMensal` com `despesas_por_conta`.
- **Motivo:** mesmo padrão da ADR-076 (dívidas vs. recorrentes); as linhas já estão
  em memória. Alternativa descartada: endpoint novo duplicaria a leitura de
  `transactions`.
- **Consequências:** `SaldoMensal` cresce mais um campo (aceito, ADR-029).

### ADR-002 — Pizza (donut) para a distribuição por categoria, com teto de 6 fatias (atende: RF03, RF04)
- **Contexto:** a skill `dataviz` prefere barra empilhada para parte-do-todo; o
  usuário pediu explicitamente pizza.
- **Decisão:** donut com no máximo 6 fatias (as menores viram "Outras"), legenda com
  percentual e tooltip com valor.
- **Motivo:** pedido do usuário; o teto de 6 evita paleta ciclada (regra da skill) e
  mantém as fatias legíveis.
- **Consequências:** a fatia "Outras" esconde categorias pequenas — visíveis na
  composição empilhada existente.

### ADR-003 — Paleta categórica própria dos gráficos, validada, em vez dos tokens de UI (atende: RNF02)
- **Contexto:** a `PALETA` atual (tokens de UI) reprova nos checks de lightness e
  separação de cor da skill `dataviz`.
- **Decisão:** constante de 6 cores derivadas de `accent`/`gold`/`warn` mais três
  tons complementares, validada pelo script.
- **Motivo:** tokens de UI não foram desenhados para série categórica.
- **Consequências:** dois conjuntos de cores no dashboard até a composição antiga
  migrar (fora do escopo).

## Riscos e trade-offs

- Mês atual sem projeção gerada → gráficos vazios → RF05 orienta.

## Critérios de aceitação

- [x] (RF01/RF02) A aba "Contas" DEVE listar contas do mês atual ordenadas por valor total (pagas + projetadas).
- [x] (RF03) A pizza DEVE mostrar categorias do mês com legenda nome + %.
- [x] (RF04) Com > 6 categorias, as menores DEVEM aparecer como "Outras".
- [x] (RF05) Sem despesa no mês, DEVE aparecer mensagem orientando gerar projeção.

## Plano de implementação

1. Estender `buscarResumoMensal` com `despesas_por_conta`.
2. Criar componentes de ranking e pizza.
3. Adicionar aba "Contas".

## Skills relacionadas

- `.agents/skills/tecnologias/recharts/` — gráficos.
- `.agents/skills/projecao-financeira/` — cálculo fica na query, não no componente.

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
