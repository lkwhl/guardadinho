---
name: tremor
description: >-
  Componentes de gráfico Tremor usados no dashboard de projeção do
  Guardadinho. Use ao montar ou alterar qualquer gráfico de saldo
  projetado, variação de gastos por categoria, ou cards de KPI do
  dashboard. Não use para a lógica de cálculo por trás dos números (ver
  skill projecao-financeira).
---

# Tremor

## Visão geral

Tremor foi escolhido (em vez de Recharts) para os gráficos do dashboard —
saldo projetado por mês e variação de gastos por categoria.

## Regras (faça)

- Use `AreaChart`/`BarChart` do Tremor para saldo projetado por mês, com
  os dados já formatados em `BRL` antes de chegar no componente (ver skill
  `convencoes` para formatação monetária).

  ```tsx
  <AreaChart
    data={saldoPorMes}
    index="mes_referencia"
    categories={["saldo_projetado"]}
    valueFormatter={(v) => formatarMoeda(v)}
  />
  ```

- Use `BadgeDelta` ou indicador percentual do Tremor para mostrar a
  variação de gastos por categoria vs. a média móvel (RF06) — o sinal
  (positivo/negativo) deve mapear para cor de forma consistente (gasto
  acima da média = alerta, abaixo = neutro/positivo).
- Componentes Tremor que exibem dado dinâmico são Client Components
  (`"use client"`) — busquem o dado via TanStack Query, não recebam prop
  calculada em cada render do Server Component pai sem cache.

## Anti-padrões (não faça)

- Não misture Tremor com Recharts no mesmo dashboard — a decisão do
  projeto foi consolidar em Tremor; não introduza a outra biblioteca sem
  atualizar esta skill e o PRD.
- Não faça o componente de gráfico calcular a média móvel ou o saldo
  projetado internamente — esse cálculo é responsabilidade da camada de
  projeção (`lib/queries/projecao.ts`), o componente só exibe o resultado
  já pronto.

## Referências

- PRD: `.spec/prd.md` → Stack técnica, RF06
- Skills relacionadas: `.agents/skills/projecao-financeira/`,
  `.agents/skills/tecnologias/tanstack/`
