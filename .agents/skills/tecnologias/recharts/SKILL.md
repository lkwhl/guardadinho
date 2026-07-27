---
name: recharts
description: >-
  Componentes de gráfico Recharts usados no dashboard de projeção do
  Guardadinho. Use ao montar ou alterar qualquer gráfico de saldo
  projetado, variação de gastos por categoria, composição de despesas ou
  comparação dívidas vs. recorrentes. Não use para a lógica de cálculo por
  trás dos números (ver skill projecao-financeira).
---

# Recharts

## Visão geral

Recharts (`recharts@^3.9.2`) é a biblioteca de gráficos do dashboard —
saldo projetado por mês, variação de gastos por categoria, composição de
despesas e comparação dívidas vs. recorrentes. Substituiu Tremor (ADR-032
em `.spec/prd.md`): `@tremor/react` exige `react@^18`, incompatível com
`react@19.2.4` usado no projeto (`ERESOLVE` na instalação).

## Regras (faça)

- Use `LineChart`/`BarChart`/`AreaChart` do Recharts para séries por mês
  (saldo projetado, dívidas vs. recorrentes), com os dados já formatados
  em `BRL` no tooltip/eixo (ver skill `convencoes` para formatação
  monetária), não no dado bruto passado ao componente.
- Listas de variação por categoria/regra (`VariacaoCategoriaList`,
  `DivergenciaProjecaoList`) são gráficos de barra Recharts, não listas
  HTML (ADR-033) — o valor exato em R$/percentual só aparece no tooltip,
  não como texto direto na tela.
- O sinal (positivo/negativo) da variação deve mapear para cor de forma
  consistente (gasto acima da média = alerta, abaixo = neutro/positivo).
- Componentes de gráfico que exibem dado dinâmico são Client Components
  (`"use client"`) — busquem o dado via TanStack Query, não recebam prop
  calculada em cada render do Server Component pai sem cache.
- Cards de valor único (`SaldoDestaqueCard`, `AcumuladoAnoCard`) não
  ganham gráfico/sparkline (ADR-034) — permanecem só o número em
  destaque.

## Anti-padrões (não faça)

- Não reintroduza `@tremor/react` ou misture com Recharts no mesmo
  dashboard sem antes checar `peerDependencies` contra a versão de React
  do projeto e atualizar esta skill + o PRD (ADR-032).
- Não implemente gráfico como SVG/CSS próprio quando o mesmo dado já pode
  ser representado por um componente Recharts existente no projeto — a
  decisão de consolidar em uma lib (ADR-032) existe para evitar manter
  dois padrões de gráfico em paralelo.
- Não faça o componente de gráfico calcular a média móvel ou o saldo
  projetado internamente — esse cálculo é responsabilidade da camada de
  projeção (`lib/queries/projecao.ts`), o componente só exibe o resultado
  já pronto.

## Referências

- PRD: `.spec/prd.md` → Stack técnica, RF06, ADR-022, ADR-032, ADR-033,
  ADR-034
- Skills relacionadas: `.agents/skills/projecao-financeira/`,
  `.agents/skills/tecnologias/tanstack/`
