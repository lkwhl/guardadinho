# Spec 022 — Dashboard: Cards separados de Pago (mês atual) e Projetado (mês seguinte) para Dívidas/Recorrentes

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia.

| Campo | Valor |
|-------|-------|
| ID | 022 |
| Slug | `dashboard-dividas-pago-projetado-proximo-mes` |
| Status | Concluída |
| Criada em | 2026-07-24 |
| Atualizada em | 2026-07-24 |
| Responsável | Usuário (dono do produto) |

## Objetivo

A spec 021 entregou um único card com 4 valores (dívida paga, dívida projetada,
recorrente paga, recorrente projetada, todos do mês atual). O usuário quer separar isso
em dois cards distintos e mudar o significado do "projetado": em vez do mês atual,
passa a ser do **mês seguinte** — mais consistente com o padrão já usado em outros
cards do dashboard ("próximo mês").

## Contexto

`SaldoMensal` (spec 021, `lib/queries/projecao.ts`) já expõe
`despesas_dividas_pagas`/`despesas_dividas_projetadas` e
`despesas_recorrentes_pagas`/`despesas_recorrentes_projetadas` por mês — nenhum campo
novo é necessário. `app/(dashboard)/page.tsx` já busca o mês seguinte de forma
independente do horizonte de 12 meses (`dataProximoMes = useResumoMensal(mesInicial, 2)`,
`saldoProximoMes = dataProximoMes?.saldo_por_mes[1]`), reaproveitado por
`SaldoDestaqueCard` e `ReceitaDespesaProximoMesCard` (ADR-064 do PRD). Esta spec segue o
mesmo padrão já validado, em vez de introduzir um novo.

## Escopo

**Dentro do escopo**
- Remover o card único `DividasRecorrentesCard` (4 valores, mês atual).
- Novo card "Pago" — dívida paga + recorrente paga, referentes ao **mês atual**.
- Novo card "Projetado" — dívida projetada + recorrente projetada, referentes ao **mês
  seguinte** (não mais o mês atual).
- Estado vazio independente por card, cada um avaliando só os próprios dois valores.

**Fora do escopo**
- Qualquer alteração no gráfico anual (`DividasRecorrentesChart`) ou no card "Total em
  dívidas nos próximos 12 meses" (`TotalDividasAnoCard`) — ambos permanecem
  inalterados.
- Qualquer alteração em `SaldoMensal`/`buscarResumoMensal`/`GET /api/projecao` — os
  campos necessários já existem (spec 021).
- Exibir o valor projetado do mês atual em qualquer lugar — deixa de ser mostrado.
- Qualquer nova consulta ao Supabase — reaproveita os dados já buscados por
  `useResumoMensal`/`dataProximoMes`, já presentes em `page.tsx`.

## Histórias de usuário

- **HU01** — Como usuário, quero ver num card só o que já paguei este mês em dívidas e
  em contas recorrentes, para saber o que já saiu do meu caixa.
- **HU02** — Como usuário, quero ver num card separado o que está projetado para o mês
  que vem em dívidas e em contas recorrentes, para me preparar para o próximo mês.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário autenticado (único usuário da V1) | Consulta os dois cards no dashboard |

## Requisitos Funcionais (EARS)

- **RF01** (HU01) — O sistema DEVE exibir um card com o valor pago (`pago = true`) de
  despesas de dívidas e o valor pago de despesas de contas recorrentes, ambos
  referentes ao mês atual. _(ubíquo)_
- **RF02** (HU01) — SE não houver despesa paga de dívida nem de conta recorrente no mês
  atual, ENTÃO o card de "Pago" DEVE exibir um estado vazio, sem afetar o card de
  "Projetado". _(indesejado)_
- **RF03** (HU02) — O sistema DEVE exibir um card com o valor projetado
  (`origem = 'gerado'`, `pago = false`) de despesas de dívidas e o valor projetado de
  despesas de contas recorrentes, ambos referentes ao **mês seguinte** ao mês atual.
  _(ubíquo)_
- **RF04** (HU02) — SE não houver despesa projetada de dívida nem de conta recorrente
  materializada para o mês seguinte, ENTÃO o card de "Projetado" DEVE exibir um estado
  vazio, sem afetar o card de "Pago". _(indesejado)_
- **RF05** — O sistema NÃO DEVE mais exibir o valor projetado do mês atual em nenhum
  card do dashboard (substituído por RF03). _(ubíquo)_

## Requisitos Não-Funcionais

- **RNF01** — Os dois cards novos DEVEM reaproveitar dados já buscados pela página
  (`data.saldo_por_mes[0]` e `saldoProximoMes`, já presente via `dataProximoMes` em
  `app/(dashboard)/page.tsx`), sem nova consulta ao Supabase nem novo hook.
- **RNF02** — Todo cálculo DEVE tratar mês sem transação como zero, nunca
  `NaN`/`undefined` — mesmo padrão RNF02 da spec 007/010/021.

## Design técnico

- Remover `components/dashboard/dividas-recorrentes-card.tsx` (substituído pelos dois
  cards abaixo) e sua importação/uso em `app/(dashboard)/page.tsx`.
- Novo `components/dashboard/dividas-recorrentes-pago-card.tsx` — recebe `mes:
  SaldoMensal | null` (mês atual, `data.saldo_por_mes[0]`), exibe
  `despesas_dividas_pagas` e `despesas_recorrentes_pagas` (RF01/RF02).
- Novo `components/dashboard/dividas-recorrentes-projetado-card.tsx` — recebe `mes:
  SaldoMensal | null` (mês seguinte, `saldoProximoMes` já calculado em `page.tsx`,
  respeitando `proximoMesVazio` já existente), exibe `despesas_dividas_projetadas` e
  `despesas_recorrentes_projetadas` (RF03/RF04/RF05).
- `app/(dashboard)/page.tsx` — troca o único `DividasRecorrentesCard` pelos dois cards
  novos, na mesma posição (aba "Visão geral"), passando `saldoProximoMes`/
  `proximoMesVazio` já existentes (mesmo padrão de `SaldoDestaqueCard` na mesma aba).

### Contratos (API / dados)

Nenhuma mudança de contrato — `GET /api/projecao` e `ResumoMensal`/`SaldoMensal`
permanecem exatamente como na spec 021.

### Integrações externas

Nenhuma.

## Dependências

- Spec 021 (`021-dashboard-dividas-vs-recorrentes.md`) — fornece os campos
  `despesas_dividas_pagas/projetadas` e `despesas_recorrentes_pagas/projetadas`
  consumidos por esta spec, sem alteração.
- `app/(dashboard)/page.tsx` (spec 015/019) — busca já existente do mês seguinte
  (`dataProximoMes`/`saldoProximoMes`/`proximoMesVazio`, ADR-064 do PRD), reaproveitada
  sem duplicar.

## Decisões técnicas (ADRs)

### ADR-001 — Projetado passa a ser do mês seguinte, não do mês atual (atende: RF03, RF05)
- **Contexto:** a spec 021 exibia o valor projetado do mês atual junto ao pago do mês
  atual no mesmo card; o usuário pediu para o "projetado" passar a ser do mês que vem.
- **Decisão:** o card de "Projetado" usa o mês seguinte ao atual
  (`saldoProximoMes`/`dataProximoMes`, já buscado independentemente do horizonte de 12
  meses, ADR-064 do PRD); o valor projetado do mês atual deixa de ser exibido em
  qualquer lugar.
- **Motivo:** decisão explícita do usuário — mais consistente com os demais cards do
  dashboard que já mostram "próximo mês" como o horizonte prospectivo mais próximo e
  relevante (`SaldoDestaqueCard`, `ReceitaDespesaProximoMesCard`), em vez de projetado
  "residual" do mês corrente.
- **Consequências:** quem quiser ver o projetado do mês atual precisa olhar o gráfico
  anual (`DividasRecorrentesChart`), que soma pago+projetado por mês sem separar os
  dois — essa spec não adiciona uma visão alternativa para esse caso.

### ADR-002 — Dois componentes de card em vez de um único parametrizável (atende: RF01, RF03)
- **Contexto:** era possível manter um único componente recebendo um parâmetro
  ("modo: pago | projetado") em vez de dois componentes separados.
- **Decisão:** dois componentes distintos, cada um com sua própria leitura de campos
  (`despesas_dividas_pagas`/`despesas_recorrentes_pagas` vs.
  `despesas_dividas_projetadas`/`despesas_recorrentes_projetadas`) e sua própria
  mensagem de estado vazio.
- **Motivo:** os dois cards recebem `SaldoMensal` de meses diferentes (atual vs.
  seguinte) e têm rótulos/mensagens de estado vazio distintos — um parâmetro de modo
  exigiria branches condicionais internos sem reduzir complexidade real (gate de
  simplicidade: a duplicação aqui é menor que a abstração).
- **Consequências:** pequena duplicação de estrutura JSX entre os dois componentes,
  aceitável dado o tamanho reduzido de cada um.

## Riscos e trade-offs

- **Risco:** remover a visão do projetado do mês atual pode surpreender quem já se
  acostumou com o card da spec 021. → Mitigação: decisão explícita do usuário nesta
  spec; o gráfico anual ainda mostra o total (pago+projetado) do mês atual de forma
  agregada.
- **Risco:** sem testes automatizados (PRD → Restrições), trocar o mês de origem do
  card "Projetado" é fácil de errar silenciosamente (usar `saldo_por_mes[0]` em vez de
  `saldoProximoMes`). → Mitigação: revisão manual comparando o card com o
  `mes_referencia` exibido em `saldoProximoMes`.

## Critérios de aceitação

- [ ] (RF01) O sistema DEVE exibir um card com dívida paga + recorrente paga do mês
  atual.
- [ ] (RF02) SE não houver despesa paga de dívida nem recorrente no mês atual, ENTÃO o
  card "Pago" DEVE exibir estado vazio, sem afetar o card "Projetado".
- [ ] (RF03) O sistema DEVE exibir um card com dívida projetada + recorrente projetada
  do mês seguinte ao atual.
- [ ] (RF04) SE não houver despesa projetada de dívida nem recorrente no mês seguinte,
  ENTÃO o card "Projetado" DEVE exibir estado vazio, sem afetar o card "Pago".
- [ ] (RF05) O sistema NÃO DEVE exibir o valor projetado do mês atual em nenhum card.

## Plano de implementação

1. Criar `components/dashboard/dividas-recorrentes-pago-card.tsx` (RF01/RF02).
2. Criar `components/dashboard/dividas-recorrentes-projetado-card.tsx` (RF03/RF04/RF05).
3. Remover `components/dashboard/dividas-recorrentes-card.tsx`.
4. Atualizar `app/(dashboard)/page.tsx`: remover o import/uso do card antigo; inserir os
   dois novos cards na mesma posição, passando `data.saldo_por_mes[0]` (pago) e
   `proximoMesVazio ? null : (saldoProximoMes ?? null)` (projetado, mesmo padrão já
   usado por `SaldoDestaqueCard`/`ReceitaDespesaProximoMesCard`).
5. Verificação manual (sem testes automatizados, PRD → Restrições): card "Pago" reflete
   o mês atual; card "Projetado" reflete o mês seguinte (conferir `mes_referencia` de
   `saldoProximoMes`); estados vazios independentes entre os dois cards; gráfico anual e
   card de total de dívidas continuam intactos.

## Skills relacionadas

- `.agents/skills/projecao-financeira/` — nenhuma lógica de cálculo nova, só leitura de
  campos já existentes (spec 021) e do mês seguinte já buscado (ADR-064 do PRD).
- `.agents/skills/arquitetura/` — dois componentes de apresentação em
  `components/dashboard/`, sem novo Route Handler.
- `.agents/skills/convencoes/` — nomenclatura em português/kebab-case dos arquivos
  novos.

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
