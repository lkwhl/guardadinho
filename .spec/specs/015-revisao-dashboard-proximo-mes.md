# Spec 015 — Revisão do dashboard: saldo do próximo mês e remoção de indicadores obsoletos

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia.

| Campo | Valor |
|-------|-------|
| ID | 015 |
| Slug | `revisao-dashboard-proximo-mes` |
| Status | Concluída |
| Criada em | 2026-07-23 |
| Atualizada em | 2026-07-23 |
| Responsável | Lucas Kuhl |

## Objetivo

O dashboard acumulou, ao longo das specs 006-011, seções que hoje pesam mais do que
ajudam: o "Fluxo de caixa futuro" (gráfico diário de 30/60/90 dias) raramente é
consultado frente a uma pergunta mais direta — "quanto vai sobrar mês que vem?" — e a
aba "Indicadores" foi desenhada num momento em que a única renda do produto era PJ
nota fiscal (Simples + INSS); com a spec 012 (CLT/Outro), esses indicadores passaram
a misturar tributação real com valores manuais, perdendo o significado. Esta spec
simplifica o dashboard: substitui o fluxo de caixa futuro por dois cards diretos sobre
o próximo mês, e remove a aba de indicadores por completo.

## Contexto

- **Fluxo de caixa futuro**: `FluxoCaixaDiarioChart` ([page.tsx:150-171](<src/app/(dashboard)/page.tsx#L150-L171>))
  exibe o saldo diário acumulado dos próximos 30/60/90 dias, alimentado por
  `calcularFluxoCaixaDiario` (spec 010, ADR-044) via `GET /api/dashboard/fluxo-caixa`.
- **Aba Indicadores**: 4 gráficos (`PercentualMensalChart`) mostrando `carga_tributaria_percentual`,
  `taxa_poupanca_percentual`, `concentracao_renda_percentual` e `percentual_confirmado`,
  todos calculados em `buscarResumoMensal` ([queries/projecao.ts:173-180](src/lib/queries/projecao.ts#L173-L180)).
  `carga_tributaria_percentual` soma bruto/líquido de **todas** as receitas do mês
  (`(receitaBruta - receitaLiquida) / receitaBruta`) sem distinguir `fonte_tipo` — para
  fontes `nota_fiscal` isso é tributação real (Simples/INSS), para `outro`/`clt` (spec
  012) é a diferença entre dois valores digitados manualmente, sem relação tributária.
  Misturar os dois no mesmo percentual não representa nada consistente.
- `SaldoDestaqueCard` ([saldo-destaque-card.tsx](src/components/dashboard/saldo-destaque-card.tsx))
  já implementa exatamente o padrão visual necessário para o novo card de saldo (título
  + número em destaque + linha de receita/despesa), reaproveitado para o mês seguinte.
- Nenhum outro componente ou rota depende de `fluxo_diario`, `calcularFluxoCaixaDiario`,
  `PercentualMensalChart` ou dos 4 campos de indicador (confirmado por busca no
  código); `gerar-analise-ia.ts` usa só `receita`/`despesa`/`saldo`/`variacao_por_categoria`.

## Escopo

**Dentro do escopo**
- Remover a seção "Fluxo de caixa futuro" da aba "Visão geral" (componente
  `FluxoCaixaDiarioChart`, botões de 30/60/90 dias).
- Remover o cálculo e o campo associados no backend: `calcularFluxoCaixaDiario`,
  `fluxo_diario` na resposta de `GET /api/dashboard/fluxo-caixa`, parâmetro `dias`
  dessa rota.
- Adicionar dois cards na aba "Visão geral", no lugar do fluxo de caixa futuro:
  1. Saldo projetado completo do **próximo mês** (receita líquida − despesa total,
     incluindo variáveis estimadas — mesmo cálculo do `SaldoMensal.saldo` já usado no
     mês atual).
  2. Receita líquida esperada e despesa total esperada do mesmo próximo mês, lado a
     lado.
- Remover a aba "Indicadores" por completo (dashboard passa a ter 3 abas: Visão
  geral / Projeção / Categorias & dívidas).
- Remover os 4 campos correspondentes de `SaldoMensal`/`buscarResumoMensal`
  (`carga_tributaria_percentual`, `taxa_poupanca_percentual`,
  `concentracao_renda_percentual`, `percentual_confirmado`) e o componente
  `PercentualMensalChart` (sem outro uso no projeto).
- Os dois novos cards buscam sempre o mês atual + o seguinte, independente do valor
  selecionado no seletor de "Horizonte" do topo do dashboard.
- Exibir um estado vazio nos novos cards quando não houver nenhuma transação
  materializada para o próximo mês (em vez de mostrar R$ 0,00 enganoso).

**Fora do escopo**
- Qualquer indicador novo específico para múltiplas fontes de renda — a aba é
  removida, não substituída por outra métrica.
- Comparação do próximo mês com o mês atual (delta/variação) nos novos cards.
- Mudanças no comportamento do seletor de "Horizonte" em si (continua controlando as
  abas Projeção e Categorias & dívidas normalmente).
- Mudanças em `ComprometidoLivreCard`, `ReservaDestaqueCard` ou
  `ReservaProjetadaChart` — continuam vindo do mesmo endpoint, só perdem o campo
  `fluxo_diario`/parâmetro `dias`.

## Histórias de usuário

- **HU01** — Como usuário, quero ver de forma direta quanto vai sobrar no próximo
  mês (com a projeção já feita), sem precisar interpretar um gráfico diário de fluxo
  de caixa, para decidir rapidamente meus próximos passos financeiros.
- **HU02** — Como usuário, quero que o dashboard não mostre indicadores que
  misturam tributação real (nota fiscal) com valores manuais (CLT/Outro), para não
  ser induzido a interpretar um número sem significado.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário autenticado (único usuário da V1) | Visualiza o dashboard |

## Requisitos Funcionais (EARS)

- **RF01** (HU01) — O sistema DEVE exibir, na aba "Visão geral", um card com o saldo
  projetado completo (receita líquida − despesa total) do mês imediatamente seguinte
  ao mês atual. _(ubíquo)_
- **RF02** (HU01) — O sistema DEVE exibir, na aba "Visão geral", um card com a
  receita líquida esperada e a despesa total esperada do mesmo mês seguinte, lado a
  lado. _(ubíquo)_
- **RF03** (HU01) — Os cards de RF01/RF02 DEVEM refletir o mês atual + o mês
  seguinte independentemente do valor selecionado no seletor de "Horizonte" do
  dashboard. _(ubíquo)_
- **RF04** (HU01) — SE não houver nenhuma `transaction` materializada para o mês
  seguinte, ENTÃO os cards de RF01/RF02 DEVEM exibir uma mensagem indicando ausência
  de projeção para aquele mês, em vez de valores zerados. _(indesejado)_
- **RF05** (HU01) — O sistema DEVE remover a seção "Fluxo de caixa futuro"
  (gráfico diário de 30/60/90 dias) da aba "Visão geral". _(ubíquo)_
- **RF06** (HU01) — O sistema NÃO DEVE calcular nem expor `fluxo_diario` em
  nenhuma resposta de API após esta spec. _(ubíquo)_
- **RF07** (HU02) — O sistema DEVE remover a aba "Indicadores" do dashboard,
  incluindo os 4 gráficos de "Carga tributária efetiva", "Taxa de poupança",
  "Concentração de renda" e "Confirmado vs. projetado". _(ubíquo)_
- **RF08** (HU02) — O sistema NÃO DEVE calcular nem expor
  `carga_tributaria_percentual`, `taxa_poupanca_percentual`,
  `concentracao_renda_percentual` nem `percentual_confirmado` em nenhuma resposta de
  API após esta spec. _(ubíquo)_

## Requisitos Não-Funcionais

- Herda RNF01-05 do PRD — sem alvo novo de performance.
- **RNF-A** — A busca dedicada dos dois novos cards (mês atual + seguinte) DEVE ser
  independente da busca usada pelas demais abas do dashboard, para não alterar a
  quantidade de meses exibida nos gráficos de Projeção/Categorias & dívidas quando o
  Horizonte estiver configurado para 1 mês.

## Design técnico

**Cards novos**: o card de saldo (RF01) reaproveita `SaldoDestaqueCard` sem
alteração de implementação, passando o `SaldoMensal` do segundo mês de uma busca
dedicada em vez do primeiro. O card de receita/despesa (RF02) é um componente novo
(`ReceitaDespesaProximoMesCard`), seguindo o mesmo padrão visual de card já usado
(`AcumuladoAnoCard`), com dois blocos lado a lado.

**Busca dedicada (RF03)**: os dois cards usam uma chamada própria a
`buscarResumoMensal(mesAtual, 2)` (ou equivalente), independente do estado `meses`
controlado pelo seletor de Horizonte, evitando que um horizonte de 1 mês afete os
gráficos das demais abas. Aceita-se uma chamada de leitura a mais ao endpoint de
projeção (mesmo trade-off do ADR-047 do PRD).

**Estado vazio (RF04)**: quando a lista de transações do mês seguinte estiver vazia
(nenhuma linha, nem receita nem despesa), os cards mostram uma mensagem ("Gere a
projeção para ver o próximo mês") em vez de valores zerados — mesmo padrão do estado
vazio já existente em `SaldoDestaqueCard`.

**Garantia de materialização**: `garantirHorizonteMinimo`, hoje chamado com 90 dias
em `GET /api/dashboard/fluxo-caixa` para alimentar o fluxo de caixa diário removido,
passa a ser chamado com **62 dias** — suficiente para garantir que o mês seguinte ao
atual esteja materializado a partir de qualquer dia do mês atual (RF04 depende dessa
garantia para não mostrar o estado vazio desnecessariamente).

**Remoção de código morto (RF05-RF08)**: removidos nesta spec —
`FluxoCaixaDiarioChart`, `PercentualMensalChart`, `calcularFluxoCaixaDiario`, campo
`fluxo_diario` e parâmetro `dias` do endpoint `/api/dashboard/fluxo-caixa`, os 4
campos de indicador em `SaldoMensal`/`buscarResumoMensal`, e o bloco da aba
"Indicadores" em `page.tsx`. `ComprometidoLivreCard`/`ReservaDestaqueCard`/
`ReservaProjetadaChart` continuam consumindo o mesmo endpoint sem alteração.

### Contratos (API / dados)

`GET /api/dashboard/fluxo-caixa` — remove o parâmetro `dias` e o campo
`fluxo_diario` da resposta:

```
// hoje
GET /api/dashboard/fluxo-caixa?dias=30
→ { comprometido_livre_por_mes, reserva, fluxo_diario }

// depois
GET /api/dashboard/fluxo-caixa
→ { comprometido_livre_por_mes, reserva }
```

`GET /api/projecao` (via `buscarResumoMensal`) — `SaldoMensal` perde 4 campos:

```
// hoje
{ mes_referencia, receita, despesa, saldo, carga_tributaria_percentual,
  despesas_fixas, despesas_variaveis, despesas_por_categoria,
  taxa_poupanca_percentual, concentracao_renda_percentual, percentual_confirmado }

// depois
{ mes_referencia, receita, despesa, saldo,
  despesas_fixas, despesas_variaveis, despesas_por_categoria }
```

### Integrações externas

Nenhuma — mudança interna de UI e limpeza de cálculo já existente.

## Dependências

- Spec 006 (`dashboard-analise-ia`) — `SaldoDestaqueCard` original.
- Spec 007 (`dashboard-maduro-projecao`) — origem dos 4 campos de indicador
  removidos e da aba "Indicadores".
- Spec 010 (`dashboard-reserva-fluxo-comprometido`) — origem do "Fluxo de caixa
  futuro" (`calcularFluxoCaixaDiario`, ADR-044/045) e do endpoint
  `/api/dashboard/fluxo-caixa`.
- Spec 012 (`fontes-renda-clt-outros`) — motivo pelo qual a "Carga tributária
  efetiva" deixou de fazer sentido.

## Decisões técnicas (ADRs)

### ADR-A — Aba "Indicadores" removida sem substituto (atende: RF07, RF08)
- **Contexto:** os 4 indicadores da aba foram desenhados sob o pressuposto de uma
  única renda tributada (nota fiscal); com múltiplos tipos de renda (spec 012), pelo
  menos um deles (carga tributária) perdeu o significado, e o usuário decidiu que
  nenhum dos 4 vale a pena manter no formato atual.
- **Decisão:** remover a aba inteira e os 4 campos de cálculo associados, sem
  introduzir um indicador substituto nesta spec.
- **Motivo:** decisão explícita do usuário — evita manter uma aba com métricas que
  não refletem a realidade de múltiplas rendas só para não deixá-la vazia.
- **Consequências:** se no futuro fizer sentido um indicador pensado para múltiplas
  fontes de renda, isso exige uma spec nova partindo do zero (sem reaproveitar os
  campos removidos aqui).

### ADR-B — Cards de "próximo mês" com busca independente do seletor de Horizonte (atende: RF03)
- **Contexto:** o seletor de "Horizonte" do dashboard controla quantos meses os
  gráficos de Projeção/Categorias & dívidas exibem, podendo ser configurado para 1
  mês — nesse caso não haveria "próximo mês" nos dados já buscados para o resto da
  página.
- **Decisão:** os dois novos cards fazem sua própria busca de 2 meses (atual +
  seguinte), independente do estado do seletor de Horizonte.
- **Motivo:** decisão explícita do usuário — evita acoplar o conceito de "próximo
  mês" (sempre relevante) ao horizonte de visualização escolhido pelo usuário para
  outras abas.
- **Consequências:** uma chamada de leitura a mais ao carregar o dashboard —
  aceitável dado o volume baixo de dados (RNF01), mesmo trade-off já aceito no
  ADR-047 do PRD (dashboard fazendo múltiplas chamadas de leitura).

### ADR-C — `garantirHorizonteMinimo` reduzido de 90 para 62 dias (atende: RF04)
- **Contexto:** os 90 dias existiam especificamente para alimentar o fluxo de caixa
  diário (removido nesta spec); os novos cards de "próximo mês" só precisam garantir
  que o segundo mês do horizonte esteja materializado.
- **Decisão:** o parâmetro passado para `garantirHorizonteMinimo` em
  `GET /api/dashboard/fluxo-caixa` muda de 90 para 62 dias — suficiente para cobrir
  o mês atual inteiro mais o mês seguinte inteiro, a partir de qualquer dia do mês
  atual.
- **Motivo:** o número anterior (90) não tinha mais justificativa depois da remoção
  do fluxo de caixa diário; 62 é o mínimo que ainda garante a cobertura exigida pelo
  RF04.
- **Consequências:** nenhuma perceptível — a materialização automática ao abrir o
  dashboard (ADR-045 do PRD) continua funcionando, só com uma janela menor.

## Riscos e trade-offs

- Remover a aba "Indicadores" sem substituto pode parecer uma perda de
  funcionalidade para quem já usava algum dos 4 indicadores → mitigação: decisão
  explícita do usuário, ciente do trade-off; nenhum dado histórico é perdido (os
  campos eram derivados, nunca persistidos).
- Uma chamada de leitura extra ao endpoint de projeção (ADR-B) → mitigação: volume
  baixo de dados e uso pessoal (RNF01), sem impacto perceptível.

## Critérios de aceitação

- [ ] (RF01) A aba "Visão geral" DEVE exibir um card com o saldo projetado completo
      do mês seguinte ao atual.
- [ ] (RF02) A aba "Visão geral" DEVE exibir um card com receita líquida e despesa
      total esperadas do mesmo mês seguinte.
- [ ] (RF03) QUANDO o seletor de Horizonte estiver em 1 mês, os cards de
      RF01/RF02 DEVEM continuar mostrando o mês seguinte normalmente.
- [ ] (RF04) SE não houver transação materializada para o mês seguinte, ENTÃO os
      cards DEVEM mostrar uma mensagem de estado vazio, não R$ 0,00.
- [ ] (RF05) A seção "Fluxo de caixa futuro" NÃO DEVE mais aparecer na aba "Visão
      geral".
- [ ] (RF06) Nenhuma resposta de API DEVE conter o campo `fluxo_diario`.
- [ ] (RF07) A aba "Indicadores" NÃO DEVE mais existir no dashboard.
- [ ] (RF08) Nenhuma resposta de API DEVE conter `carga_tributaria_percentual`,
      `taxa_poupanca_percentual`, `concentracao_renda_percentual` ou
      `percentual_confirmado`.

## Plano de implementação

1. Remover `FluxoCaixaDiarioChart`, `PercentualMensalChart` e o bloco de código da
   aba "Indicadores" em `page.tsx`; atualizar a lista `TABS` para 3 itens.
2. Remover `calcularFluxoCaixaDiario`, o campo `fluxo_diario` e o parâmetro `dias`
   do endpoint `/api/dashboard/fluxo-caixa`; ajustar `garantirHorizonteMinimo` para
   62 dias.
3. Remover os 4 campos de indicador de `SaldoMensal`/`buscarResumoMensal`.
4. Criar `ReceitaDespesaProximoMesCard` e adicionar a busca dedicada de 2 meses
   (independente do seletor de Horizonte) na página do dashboard.
5. Adicionar o estado vazio (RF04) reaproveitando o padrão de `SaldoDestaqueCard`.
6. Validação manual (lint + typecheck, sem testes automatizados nesta fase):
   conferir os cards com horizonte em 1 mês, com o mês seguinte materializado e sem
   materializar, e confirmar que a aba Indicadores não aparece mais.

## Skills relacionadas

- `.agents/skills/arquitetura/` — remoção de rota/campo de API, sem mudar o padrão
  de Route Handler existente.
- `.agents/skills/projecao-financeira/` — ajuste do horizonte de materialização
  automática (`garantirHorizonteMinimo`).
- `.agents/skills/tecnologias/tanstack/` — busca dedicada independente do estado de
  horizonte da página.
- `.agents/skills/convencoes/` — nomenclatura do novo componente
  `ReceitaDespesaProximoMesCard`.

## Checklist de autorrevisão da spec

- [x] Nenhum marcador `[NECESSITA CLARIFICAÇÃO]` pendente.
- [x] Todo RF é observável, testável e usa um padrão EARS.
- [x] Todo RF rastreia a uma história de usuário; todo critério rastreia a um RF.
- [x] "Fora do escopo" está preenchido.
- [x] RNF são mensuráveis (sem termos vagos).
- [x] Critérios de aceitação são verificáveis.
- [x] Toda ADR tem motivo e alternativas descartadas.
- [x] A spec não contém código de produção (descreve o quê/porquê, não o como).
- [x] Sem complexidade não justificada (nenhum indicador substituto foi inventado;
      remoção sem substituto foi decisão explícita do usuário).
