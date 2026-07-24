# Spec 021 — Dashboard: Dívidas vs. Contas Recorrentes e Total de Dívidas no Ano

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia.

| Campo | Valor |
|-------|-------|
| ID | 021 |
| Slug | `dashboard-dividas-vs-recorrentes` |
| Status | Concluída |
| Criada em | 2026-07-24 |
| Atualizada em | 2026-07-24 |
| Responsável | Usuário (dono do produto) |

## Objetivo

O usuário PJ do Guardadinho (PRD → Objetivo) já cadastra dívidas (spec 009) e contas
recorrentes (PRD RF01), mas o dashboard não separa quanto do seu gasto mensal e anual
vem de cada origem. Esta spec adiciona ao dashboard uma comparação entre o valor pago e
projetado em dívidas vs. contas recorrentes no mês atual, uma visão anual (12 meses) da
mesma comparação, e um card com o total projetado de dívidas dentro do próximo ano.

## Contexto

`transactions` já tem `divida_id` (spec 009) e `recurring_rule_id` (PRD → Modelo de
dados) como origens mutuamente exclusivas de despesa. O dashboard já calcula
`SaldoMensal` por mês num horizonte fixo de 12 meses a partir do mês atual (ADR-071 do
PRD) via `buscarResumoMensal` (`lib/queries/projecao.ts`), incluindo `despesas_fixas`/
`despesas_variaveis` — mas esses dois campos classificam por `tipo_valor` da regra
recorrente (fixo vs. variável), não por origem (dívida vs. recorrente), e não distinguem
pago vs. projetado. Não existe hoje nenhum indicador que separe "quanto é dívida" de
"quanto é conta recorrente" no dashboard.

## Escopo

**Dentro do escopo**
- Card com o valor pago (`pago = true`) e o valor projetado (`origem = 'gerado'`,
  `pago = false`) de despesas de dívidas, e o mesmo par de valores para despesas de
  contas recorrentes, referentes ao mês atual.
- Gráfico comparando, mês a mês, ao longo dos 12 meses do horizonte do dashboard, o
  total de despesas de dívidas vs. o total de despesas de contas recorrentes.
- Card de destaque com o valor total de despesas de dívidas (pagas + projetadas) somado
  nos 12 meses do horizonte a partir do mês atual.
- Classificação de "conta recorrente" incluindo regras fixas e variáveis (qualquer
  despesa com `recurring_rule_id` preenchido).
- Inserção dos novos componentes na aba "Visão geral" do dashboard, junto aos cards de
  destaque já existentes (`SaldoDestaqueCard`, `ReservaDestaqueCard`,
  `AcumuladoAnoCard`, `ReceitaDespesaProximoMesCard`).

**Fora do escopo**
- Alterar os campos `despesas_fixas`/`despesas_variaveis` já existentes em `SaldoMensal`
  ou os componentes que os consomem (`ComposicaoDespesasChart`).
- Alterar a definição de "comprometido"/"livre" da spec 010 (que exclui despesas
  variáveis por serem estimativa) — esta spec usa um critério diferente e
  propositalmente mais amplo para "conta recorrente" (ver ADR-003).
- Qualquer materialização automática de projeção — mantém a reversão do ADR-069 do
  PRD; se a projeção não cobrir os 12 meses, os indicadores desta spec refletem só o
  que já está materializado.
- Persistência nova — todos os valores são derivados por agregação read-only sobre
  `transactions` já existente.
- Detalhamento por dívida/regra individual nesses novos componentes (isso já existe em
  `DividasQuitacaoList`/`VariacaoCategoriaList`) — esta spec é uma visão agregada por
  origem (dívida vs. recorrente), não por item.

## Histórias de usuário

- **HU01** — Como usuário, quero ver quanto já paguei e quanto ainda vou pagar este mês
  em dívidas vs. em contas recorrentes, para entender a composição do meu compromisso
  mensal.
- **HU02** — Como usuário, quero comparar dívidas e contas recorrentes ao longo dos
  próximos 12 meses, para enxergar a tendência anual de cada tipo de compromisso.
- **HU03** — Como usuário, quero ver o valor total que vou pagar em dívidas dentro do
  próximo ano, para dimensionar esse compromisso de forma direta.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário autenticado (único usuário da V1) | Consulta os novos indicadores no dashboard |

## Requisitos Funcionais (EARS)

- **RF01** (HU01) — O sistema DEVE exibir, para o mês atual, o valor pago
  (`pago = true`) e o valor projetado (`origem = 'gerado'`, `pago = false`) de despesas
  vinculadas a dívidas (`divida_id` preenchido), separadamente do valor pago e do valor
  projetado de despesas vinculadas a contas recorrentes (`recurring_rule_id`
  preenchido). _(ubíquo)_
- **RF02** (HU01) — SE não houver nenhuma transação de dívida nem de conta recorrente
  materializada para o mês atual, ENTÃO o sistema DEVE exibir um estado vazio convidando
  o usuário a gerar a projeção, mesmo padrão já usado pelos demais cards do dashboard
  (ex.: `SaldoDestaqueCard`). _(indesejado)_
- **RF03** (HU02) — O sistema DEVE exibir, para cada um dos 12 meses do horizonte do
  dashboard, o valor total (pago + projetado) de despesas de dívidas e o valor total de
  despesas de contas recorrentes, lado a lado, permitindo comparar a tendência entre os
  dois ao longo do ano. _(ubíquo)_
- **RF04** (HU03) — O sistema DEVE exibir um card com o valor total de despesas de
  dívidas (pagas + projetadas) somado nos 12 meses do horizonte a partir do mês atual.
  _(ubíquo)_
- **RF05** (HU03) — SE o horizonte materializado cobrir menos que os 12 meses do
  dashboard, ENTÃO o valor total de dívidas do card (RF04) DEVE refletir somente os
  meses efetivamente materializados, sem erro e sem extrapolar meses sem dado.
  _(indesejado)_
- **RF06** — O sistema DEVE classificar como "conta recorrente" toda despesa vinculada
  a `recurring_rule_id`, independentemente de a regra ser `tipo_valor = fixo` ou
  `variavel`. _(ubíquo)_

## Requisitos Não-Funcionais

- **RNF01** — Todos os campos novos (RF01, RF03-RF06) DEVEM ser derivados dos mesmos
  dados já lidos por `buscarResumoMensal` (uma única consulta a `transactions` por
  horizonte), sem SELECT adicional ao Supabase — mesmo princípio do ADR-029 do PRD.
- **RNF02** — Todo cálculo de soma DEVE tratar mês sem transação como zero, nunca
  `NaN`/`undefined` — mesmo padrão RNF02 da spec 007/010.
- **RNF03** — Os novos indicadores DEVEM operar sob as mesmas policies de RLS por
  `user_id` já vigentes em `transactions` — nenhuma policy nova.

## Design técnico

- `lib/queries/projecao.ts` (`buscarResumoMensal`): adicionar `divida_id` ao SELECT já
  existente de `transactions` (hoje seleciona `mes_referencia, categoria_id,
  recurring_rule_id, income_source_id, valor, valor_liquido, tipo, pago`) e ao tipo
  `LinhaTransacao` — nenhuma consulta nova, só uma coluna a mais na já existente
  (RNF01).
- `SaldoMensal` ganha quatro campos novos, calculados por mês a partir das mesmas
  `linhasDoMes` já filtradas (mesmo bloco que hoje calcula `despesas_fixas`/
  `despesas_variaveis`):
  - `despesas_dividas_pagas` — soma de `valor` onde `divida_id != null` e `pago = true`.
  - `despesas_dividas_projetadas` — soma de `valor` onde `divida_id != null` e
    `pago = false`.
  - `despesas_recorrentes_pagas` — soma de `valor` onde `recurring_rule_id != null` e
    `pago = true`.
  - `despesas_recorrentes_projetadas` — soma de `valor` onde `recurring_rule_id != null`
    e `pago = false`.
- `ResumoMensal` ganha um campo agregado novo, `total_dividas_horizonte`, somando
  `despesas_dividas_pagas + despesas_dividas_projetadas` de todos os meses de
  `saldo_por_mes` — calculado no mesmo lugar que já centraliza `acumulado_ano`, sem
  round-trip adicional ao banco (RF04/RF05).
- Sem endpoint novo — `GET /api/projecao` (já consumido via `useResumoMensal` em
  `app/(dashboard)/page.tsx`) passa a incluir os campos novos na mesma resposta.
- Componentes novos em `components/dashboard/`:
  - `dividas-recorrentes-card.tsx` — os 4 valores do mês atual (RF01), com estado vazio
    (RF02).
  - `dividas-recorrentes-chart.tsx` — gráfico de barras (Recharts, padrão ADR-032 do
    PRD) com os 12 meses do horizonte, dívidas vs. recorrentes (RF03).
  - `total-dividas-ano-card.tsx` — card de destaque único com `total_dividas_horizonte`
    (RF04/RF05), mesmo padrão visual de `AcumuladoAnoCard` (ADR-034 do PRD: card de
    valor único, sem gráfico).
- `app/(dashboard)/page.tsx` — os três componentes novos entram na aba "Visão geral",
  junto aos cards já existentes; nenhum componente/aba existente é removido ou alterado.

### Contratos (API / dados)

**`GET /api/projecao`** — campos novos na resposta já existente (`ResumoMensal`):

```json
{
  "saldo_por_mes": [
    {
      "mes_referencia": "2026-07",
      "receita": 8000.00,
      "despesa": 3200.00,
      "saldo": 4800.00,
      "despesas_fixas": 1800.00,
      "despesas_variaveis": 1400.00,
      "despesas_dividas_pagas": 350.00,
      "despesas_dividas_projetadas": 0.00,
      "despesas_recorrentes_pagas": 1200.00,
      "despesas_recorrentes_projetadas": 1650.00,
      "despesas_por_categoria": []
    }
  ],
  "total_dividas_horizonte": 4200.00
}
```

Sem mudança de contrato em `despesas_fixas`/`despesas_variaveis`/`acumulado_ano`/
`variacao_por_categoria`/`divergencias` — só campos adicionais.

### Integrações externas

Nenhuma — mesma superfície das specs 005-010 (Supabase Postgres + RLS).

## Dependências

- Spec 009 (`009-dividas-compras.md`) — coluna `transactions.divida_id`, consumida por
  RF01/RF03/RF04.
- Spec 005 (`005-transacoes-projecao-dashboard.md`) — `buscarResumoMensal` e o
  horizonte de 12 meses, estendidos por esta spec.
- Spec 010 (`010-dashboard-reserva-fluxo-comprometido.md`) — precedente de cálculo
  derivado em memória sem nova consulta (ADR-029 do PRD), seguido por esta spec.
- `.agents/skills/projecao-financeira/` — regra central de que métricas de exibição
  derivam de dados já materializados, sem lógica de materialização nova.

## Decisões técnicas (ADRs)

### ADR-001 — Extensão de `SaldoMensal`/`buscarResumoMensal`, sem endpoint novo (atende: RF01, RF03, RF04)
- **Contexto:** era preciso decidir se os valores de dívida/recorrente por mês entram
  na mesma consulta já usada por `buscarResumoMensal` ou num endpoint dedicado (padrão
  já usado no ADR-047 do PRD para métricas de reserva/fluxo de caixa).
- **Decisão:** adicionar `divida_id` ao SELECT já existente de `buscarResumoMensal` e
  derivar os quatro campos novos por mês em memória, sem nova consulta ao Supabase nem
  endpoint novo — os dados entram na resposta já existente de `GET /api/projecao`.
- **Motivo:** o horizonte (12 meses a partir do mês atual) e a fonte de dados
  (`transactions`) já são exatamente os mesmos usados por `SaldoMensal`; criar um
  endpoint novo duplicaria a mesma consulta cara já existente, ao contrário do caso do
  ADR-047 (que usava uma janela/fonte diferente).
- **Consequências:** `buscarResumoMensal` cresce mais uma responsabilidade — mesmo
  trade-off já aceito no ADR-029 do PRD.

### ADR-002 — Total de dívidas do ano como campo agregado na API, não calculado no componente (atende: RF04, RF05)
- **Contexto:** era preciso decidir se a soma dos 12 meses de despesas de dívida é
  feita no backend (novo campo em `ResumoMensal`) ou no componente de UI (reduzindo
  sobre `saldo_por_mes` já recebido pelo client).
- **Decisão:** novo campo `total_dividas_horizonte` em `ResumoMensal`, calculado no
  mesmo lugar que já centraliza `acumulado_ano` (`lib/queries/projecao.ts`).
- **Motivo:** mantém a lógica de agregação centralizada na camada de queries, mesmo
  padrão de `acumulado_ano`, evitando duplicar a soma em cada componente que precisar
  do total.
- **Consequências:** nenhuma relevante — cálculo trivial sobre dado já em memória.

### ADR-003 — "Conta recorrente" inclui fixas e variáveis, critério mais amplo que "comprometido" (atende: RF06)
- **Contexto:** o critério de "comprometido" já existente no dashboard (ADR-002/043 do
  PRD, spec 010) exclui despesas variáveis por serem estimativa, não compromisso certo.
  Era preciso decidir se esta comparação usa o mesmo critério.
- **Decisão:** para esta comparação (que mede gasto real por origem, não compromisso
  garantido), "conta recorrente" = toda despesa com `recurring_rule_id` preenchido, sem
  distinguir `tipo_valor`.
- **Motivo:** decisão explícita do usuário na rodada de clarificação — o objetivo aqui
  é comparar dívida vs. recorrente como categorias de origem do gasto, não medir
  compromisso garantido do mês.
- **Consequências:** este critério é intencionalmente mais amplo que o de
  "comprometido" usado em outras partes do dashboard (spec 010) — os dois números não
  são diretamente comparáveis entre si; documentado aqui para não confundir na leitura
  futura do código.

## Riscos e trade-offs

- **Risco:** os campos já existentes `despesas_fixas`/`despesas_variaveis` calculam
  `despesas_variaveis` por subtração (`despesaTotal - despesas_fixas`), o que hoje
  também absorve despesas de dívida (sem `recurring_rule_id`) dentro do bucket
  "variáveis" — uma imprecisão de nomenclatura pré-existente, não introduzida por esta
  spec. → Mitigação: nenhuma nesta spec (fora de escopo); os campos novos desta spec
  (`despesas_dividas_*`/`despesas_recorrentes_*`) são calculados por filtro direto de
  origem, não por subtração, e não têm essa ambiguidade.
- **Risco:** sem materialização automática (ADR-069 do PRD), o card de total de
  dívidas (RF04) pode mostrar um valor menor que o real se o usuário não tiver gerado a
  projeção para os 12 meses inteiros. → Mitigação: aceito explicitamente pelo usuário
  na rodada de clarificação — mesmo comportamento já presente nos demais cards do
  dashboard (RF02/RF05).
- **Risco:** sem testes automatizados (PRD → Restrições), a lógica de soma
  pago/projetado por origem é a parte mais fácil de quebrar silenciosamente se um
  filtro (`divida_id` vs. `recurring_rule_id`) for invertido. → Mitigação: revisão
  manual cuidadosa comparando os totais exibidos com uma consulta direta no Supabase
  antes de concluir (skill `projecao-financeira`).

## Critérios de aceitação

- [ ] (RF01) O sistema DEVE exibir, no mês atual, os 4 valores: dívida paga, dívida
  projetada, recorrente paga, recorrente projetada.
- [ ] (RF02) SE não houver transação de dívida nem recorrente materializada para o mês
  atual, ENTÃO o sistema DEVE exibir estado vazio convidando a gerar a projeção.
- [ ] (RF03) O sistema DEVE exibir um gráfico com os 12 meses do horizonte comparando
  total de dívidas vs. total de recorrentes por mês.
- [ ] (RF04) O sistema DEVE exibir um card com o total de despesas de dívidas somado
  nos 12 meses do horizonte.
- [ ] (RF05) SE o horizonte materializado for menor que 12 meses, ENTÃO o total de
  dívidas do card DEVE refletir só os meses materializados, sem erro.
- [ ] (RF06) O sistema DEVE classificar despesas de regras fixas e variáveis igualmente
  como "conta recorrente".

## Plano de implementação

1. Adicionar `divida_id` ao SELECT e ao tipo `LinhaTransacao` de `buscarResumoMensal`
   (`lib/queries/projecao.ts`).
2. Estender `SaldoMensal` com `despesas_dividas_pagas`, `despesas_dividas_projetadas`,
   `despesas_recorrentes_pagas`, `despesas_recorrentes_projetadas`, calculados a partir
   das `linhasDoMes` já filtradas (RF01, RF06).
3. Adicionar `total_dividas_horizonte` a `ResumoMensal`, somando os campos de dívida de
   todos os meses de `saldo_por_mes` (RF04, RF05).
4. Criar `components/dashboard/dividas-recorrentes-card.tsx` (RF01, RF02).
5. Criar `components/dashboard/dividas-recorrentes-chart.tsx` (RF03, Recharts).
6. Criar `components/dashboard/total-dividas-ano-card.tsx` (RF04, RF05).
7. Inserir os três componentes na aba "Visão geral" de `app/(dashboard)/page.tsx`,
   mantendo os componentes/abas já existentes intactos.
8. Verificação manual (sem testes automatizados, PRD → Restrições): mês sem projeção
   mostra estado vazio; soma dos 4 valores do mês atual bate com uma consulta direta em
   `transactions`; gráfico anual reflete os 12 meses corretamente; card de total de
   dívidas não ultrapassa a soma dos meses efetivamente materializados.

## Skills relacionadas

- `.agents/skills/projecao-financeira/` — extensão de `buscarResumoMensal`; regra de
  que exibição deriva de dados já materializados, sem lógica de materialização nova.
- `.agents/skills/database/` — leitura adicional da coluna já existente `divida_id`,
  sem alteração de schema.
- `.agents/skills/tecnologias/tanstack/` — reaproveitamento do hook `useResumoMensal`
  já existente, sem hook novo.
- `.agents/skills/tecnologias/tremor/` — nome desatualizado (ver ADR-032 do PRD): o
  gráfico novo desta spec segue o padrão Recharts já em uso no restante do dashboard,
  não Tremor.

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
