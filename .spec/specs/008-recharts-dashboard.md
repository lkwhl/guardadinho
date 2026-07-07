# Spec 008 — Recharts no dashboard: substituição dos gráficos SVG próprios

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia.

| Campo | Valor |
|-------|-------|
| ID | 008 |
| Slug | `recharts-dashboard` |
| Status | Concluída |
| Criada em | 2026-07-06 |
| Atualizada em | 2026-07-06 |
| Responsável | Usuário (dono do produto) |

## Objetivo

Substituir os gráficos do dashboard, hoje implementados como componentes SVG/CSS
próprios (ADR-006 da spec 005), por uma biblioteca de charting madura (Recharts) — sem
mudar nenhum dado ou cálculo exibido, só a camada de apresentação.

## Contexto

As specs 005, 006 e 007 implementaram todos os gráficos do dashboard como componentes
próprios porque, no momento daquela decisão, `@tremor/react@3.18.7` (única versão
publicada) exigia `react@^18.0.0` como peer dependency — o projeto usa `react@19.2.4` —
e a instalação falhava (`ERESOLVE`). Essa decisão está registrada em três lugares:
ADR-006 (spec 005), ADR-004 (spec 006) e a nota de Stack técnica do PRD (ADR-022).

Ao investigar esta spec, foi confirmado no registro do npm (`npm view <pacote>
peerDependencies`, 2026-07-06) que:

- `@tremor/react` **continua** incompatível — mesmo a versão beta v4 exige
  `react: ^18.0.0`.
- `recharts@3.9.2` declara `peerDependencies.react: '^16.8.0 || ^17.0.0 || ^18.0.0 ||
  ^19.0.0'` — compatível com React 19 nativamente, sem `--legacy-peer-deps`.

Ou seja, o fato que motivou a ADR-006/ADR-004/ADR-022 (incompatibilidade de qualquer
lib de gráfico com React 19) não é mais verdadeiro para Recharts especificamente — o
usuário optou por reabrir a decisão e adotar Recharts.

## Escopo

**Dentro do escopo**
- Substituir por Recharts os gráficos hoje implementados como SVG próprio:
  `SaldoProjetadoChart`, `ReceitaDespesaChart`, `ComposicaoDespesasChart`,
  `PercentualMensalChart` (usado 4× no dashboard — carga tributária, taxa de
  poupança, concentração de renda, confirmado vs. projetado) e
  `DespesasPorCategoriaComposicao`.
- Converter `VariacaoCategoriaList` e `DivergenciaProjecaoList` — hoje listas HTML —
  em gráficos de barra Recharts.
- Adicionar `recharts` como dependência do projeto.
- Preservar a paleta monocromática zinc (ADR-007 do PRD) nos gráficos novos — sem
  introduzir cores de acento.
- Preservar o comportamento de estado vazio ("Nenhuma transação materializada neste
  horizonte ainda.", etc.) e de tooltip por item ao passar o mouse, equivalentes aos
  já existentes.

**Fora do escopo**
- `SaldoDestaqueCard` e `AcumuladoAnoCard` continuam como cards de número único, sem
  virar gráfico (não há série de dados que justifique um gráfico num card de valor
  único) — decisão explícita do usuário.
- Qualquer alteração em `lib/queries/projecao.ts`, `lib/actions/` ou nos contratos de
  API (`GET /api/projecao`) — esta spec é só troca de camada de apresentação; os
  mesmos dados já calculados pela spec 007 continuam sendo consumidos como estão.
- Dark mode, animações elaboradas de transição, exportar gráfico como imagem, ou
  qualquer interação de drill-down — não foi pedido pelo usuário.
- Novos tipos de gráfico ou novas métricas além dos já existentes (specs 005–007) —
  esta spec não adiciona nem remove nenhum indicador do dashboard.
- Reavaliar a exceção de custo/free tier ou qualquer outra ADR não relacionada a
  gráficos.

## Histórias de usuário

- **HU01** — Como usuário, quero que os gráficos do dashboard usem uma biblioteca de
  charting madura, para ter visualizações mais robustas e consistentes do que os
  componentes SVG próprios atuais permitem.
- **HU02** — Como usuário, quero que a variação de gastos por categoria e a
  divergência entre estimativa e valor real sejam exibidas como gráfico, não como
  lista de texto, para comparar os valores visualmente com mais facilidade.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário autenticado (único usuário da V1) | Consulta os gráficos do dashboard |

## Requisitos Funcionais (EARS)

- **RF01** (HU01) — O sistema DEVE renderizar `SaldoProjetadoChart`,
  `ReceitaDespesaChart`, `ComposicaoDespesasChart`, os quatro indicadores percentuais
  mensais (carga tributária, taxa de poupança, concentração de renda, confirmado vs.
  projetado) e `DespesasPorCategoriaComposicao` usando a biblioteca Recharts, em vez
  dos componentes SVG próprios existentes. _(ubíquo)_
- **RF02** (HU02) — O sistema DEVE renderizar a variação de gastos por categoria e a
  divergência entre estimativa e valor real como gráficos de barra em Recharts, em
  vez das listas HTML existentes (`VariacaoCategoriaList`,
  `DivergenciaProjecaoList`). _(ubíquo)_
- **RF03** — O sistema DEVE manter `SaldoDestaqueCard` e `AcumuladoAnoCard` como cards
  de número único, sem gráfico. _(ubíquo)_
- **RF04** — Nenhuma alteração em `lib/queries/projecao.ts`, em `lib/actions/` ou nos
  contratos de `GET /api/projecao` DEVE ocorrer nesta spec — só a camada de
  apresentação muda. _(ubíquo)_
- **RF05** — Os gráficos DEVEM usar exclusivamente as cores já definidas na paleta
  monocromática zinc do projeto (`foreground`, `muted-foreground`, `destructive`),
  sem introduzir cores novas. _(ubíquo)_
- **RF06** — SE não houver dado para um gráfico no horizonte consultado (ex.: nenhuma
  transação materializada), ENTÃO o sistema DEVE exibir a mesma mensagem de estado
  vazio já usada na implementação anterior, sem quebrar o layout da página.
  _(indesejado)_
- **RF07** — O sistema DEVE exibir, ao passar o mouse sobre um item do gráfico (mês
  ou categoria/regra), um tooltip com o rótulo e o valor formatado — equivalente ao
  comportamento hoje oferecido via `<title>` no SVG. _(evento)_

## Requisitos Não-Funcionais

- **RNF01** — A biblioteca de gráficos adotada DEVE instalar com
  `peerDependencies` compatíveis com `react@19.2.4` sem a flag
  `--legacy-peer-deps` — requisito que motivou esta spec (ver Contexto).
- **RNF02** — Nenhum valor numérico exibido (saldo, percentuais, totais) DEVE mudar
  em relação à implementação anterior — a troca de biblioteca não deve alterar
  nenhum cálculo, só a renderização visual.

## Design técnico

Troca pontual de implementação dos componentes de apresentação já existentes em
`components/dashboard/`, mantendo as mesmas props/tipos de dados (`SaldoMensal`,
`VariacaoCategoria`, `DivergenciaOrigem`, `AcumuladoAno`, `DespesaCategoria` — todos
de `lib/queries/projecao.ts`) e os mesmos pontos de uso em
`app/(dashboard)/page.tsx`.

- `SaldoProjetadoChart` → `LineChart`/`AreaChart` do Recharts.
- `ReceitaDespesaChart` → `BarChart` com duas séries (receita líquida, despesa).
- `ComposicaoDespesasChart` → `BarChart` empilhado (fixas + variáveis, `stackId`
  comum).
- `PercentualMensalChart` → `BarChart` (ou gráfico divergente com `ReferenceLine` em
  zero), reaproveitado pelos quatro indicadores percentuais via props, mesmo padrão
  de componente único parametrizado já usado na implementação anterior.
- `DespesasPorCategoriaComposicao` → `BarChart` empilhado (100%) por categoria; como
  o dado vem da API no formato "lista de categorias por mês"
  (`despesas_por_categoria: DespesaCategoria[]` dentro de cada `SaldoMensal`), o
  componente pivota esse formato para o formato "largo" que o Recharts espera (uma
  chave por categoria em cada objeto de mês) — pivô feito no componente, não na
  query (RF04).
- `VariacaoCategoriaList` → `BarChart` (categoria no eixo, variação percentual na
  barra, cor de alerta quando positiva — mesma regra visual já existente).
- `DivergenciaProjecaoList` → `BarChart` (regra/fonte no eixo, divergência percentual
  média na barra).
- Cores: reutilizar as variáveis de cor já definidas para o tema zinc do projeto
  (as mesmas classes/tokens usados hoje em `fill-foreground`,
  `fill-muted-foreground`, `fill-destructive`), resolvidas para valores concretos
  aceitos pelo Recharts (a biblioteca não aceita classes Tailwind diretamente em
  `fill`/`stroke`) — sem criar nenhuma cor nova.
- Responsividade: usar `ResponsiveContainer` do Recharts, equivalente ao `viewBox`
  responsivo já usado nos componentes SVG próprios.

### Contratos (API / dados)

Nenhum contrato novo. Os componentes continuam recebendo exatamente os mesmos tipos
já exportados por `lib/queries/projecao.ts` (spec 007): `SaldoMensal[]`,
`VariacaoCategoria[]`, `DivergenciaOrigem[]`, `AcumuladoAno`. `GET /api/projecao` não
muda.

### Integrações externas

Nenhuma — `recharts` é uma dependência de build/runtime do frontend, não um serviço
externo.

## Dependências

- Spec 005 (`005-transacoes-projecao-dashboard.md`, Concluída) — define os gráficos
  originais e a ADR-006 que esta spec substitui.
- Spec 006 (`006-dashboard-analise-ia.md`, Concluída) — define a ADR-004 que esta
  spec substitui.
- Spec 007 (`007-dashboard-maduro-projecao.md`, Concluída) — define os tipos de dados
  (`SaldoMensal`, `DivergenciaOrigem`, `AcumuladoAno`) e os componentes adicionais
  (`ComposicaoDespesasChart`, `PercentualMensalChart`,
  `DespesasPorCategoriaComposicao`, `DivergenciaProjecaoList`) que esta spec
  reimplementa.
- `.agents/skills/tecnologias/tremor/` — desatualizada (recomenda-se revisão via
  `sdd-enhance` após esta spec, já que o projeto não usa mais Tremor nem
  componentes próprios).

## Decisões técnicas (ADRs)

### ADR-001 — Recharts como biblioteca de gráficos, revertendo ADR-006 (spec 005) / ADR-004 (spec 006) / ADR-022 (PRD) (atende: RF01, RNF01)
- **Contexto:** as três ADRs anteriores rejeitaram lib de gráficos porque
  `@tremor/react` exigia React 18 e o projeto usa React 19, causando falha de
  instalação (`ERESOLVE`). O usuário pediu para reabrir essa decisão.
- **Decisão:** adotar `recharts@^3.9.2`, confirmada compatível com `react@19.2.4`
  via `peerDependencies` sem `--legacy-peer-deps` (checado no registro do npm em
  2026-07-06). Recharts foi escolhida entre as alternativas apresentadas (Visx,
  Nivo, Chart.js/react-chartjs-2) por ter API declarativa em componentes React, ser
  a mais popular do ecossistema e já ter sido a alternativa cogitada (e descartada
  só pelo motivo do Tremor) na ADR-006 original da spec 005.
- **Motivo:** o fato que motivou as três ADRs anteriores (nenhuma lib compatível com
  React 19) não é mais verdadeiro para Recharts — mantê-las seria ignorar uma
  mudança real de contexto técnico.
- **Consequências:** `@tremor/react` continua incompatível e não deve ser
  reconsiderada sem antes checar `peerDependencies` novamente; a skill
  `.agents/skills/tecnologias/tremor/` fica definitivamente desatualizada
  (recomenda-se removê-la ou substituí-la por uma skill `tecnologias/recharts` via
  `sdd-enhance`/`sdd-skill` após esta spec).

### ADR-002 — Listas de categoria/regra viram gráficos de barra (atende: RF02)
- **Contexto:** `VariacaoCategoriaList` e `DivergenciaProjecaoList` eram listas HTML
  porque não havia biblioteca de gráficos disponível quando foram criadas (specs 005
  e 007).
- **Decisão:** ambas passam a ser `BarChart` do Recharts (categoria/regra no eixo,
  percentual na barra), mantendo a mesma regra de cor (alerta quando o valor é
  positivo/acima da média).
- **Motivo:** decisão do usuário — mais consistente visualmente com os demais
  gráficos do dashboard, e compara os valores mais rápido do que uma lista de texto.
- **Consequências:** perde-se a exibição direta do valor em R$ ao lado do
  percentual (hoje visível na lista) — a implementação deve decidir se isso vai
  para o tooltip do gráfico ou se é omitido; qualquer perda de informação percebida
  pelo usuário deve ser revisitada numa spec futura.

### ADR-003 — Cards de valor único não ganham gráfico (atende: RF03)
- **Contexto:** era preciso decidir se `SaldoDestaqueCard` e `AcumuladoAnoCard`
  também ganhariam uma representação gráfica (ex.: sparkline) nesta spec.
- **Decisão:** ambos continuam como estão — só o número em destaque, sem gráfico.
- **Motivo:** decisão do usuário — um card de valor único não tem uma série de
  dados que justifique virar gráfico; adicionar um sparkline seria complexidade sem
  requisito que a justifique (gate de simplicidade).
- **Consequências:** se o usuário quiser tendência visual nesses cards no futuro
  (ex.: sparkline dos últimos meses), isso exige uma spec nova revisitando esta
  decisão.

## Riscos e trade-offs

- **Risco:** Recharts adiciona uma dependência de bundle (peso no client) que os
  componentes SVG próprios não tinham. → Mitigação: nenhuma formal (sem RNF de
  performance/bundle size no PRD — uso pessoal, RNF01 do PRD já aceita o
  trade-off).
- **Risco:** customizar a paleta monocromática zinc dentro do Recharts (que por
  padrão usa cores próprias) exige mapear manualmente cada cor usada — se algum
  gráfico não for revisado com atenção, pode vazar uma cor default da lib,
  quebrando a identidade visual (ADR-007 do PRD). → Mitigação: RF05 exige checar
  isso; revisão manual de cada gráfico migrado antes de concluir a spec (sem testes
  automatizados/visuais, ver Restrições do PRD).
- **Risco:** a conversão de `VariacaoCategoriaList`/`DivergenciaProjecaoList` para
  gráfico de barra pode reduzir a legibilidade do valor exato em R$/percentual que
  a lista HTML mostrava diretamente no texto. → Mitigação: usar o tooltip do
  Recharts (RF07) para exibir o valor exato ao passar o mouse.
- **Risco:** se uma versão futura do Recharts quebrar compatibilidade com uma
  versão futura do React, o projeto fica no mesmo tipo de bloqueio que motivou a
  ADR-006 original. → Mitigação: nenhuma automática — checar `peerDependencies`
  antes de qualquer upgrade de major version do React ou do Recharts.

## Critérios de aceitação

- [ ] (RF01) `SaldoProjetadoChart`, `ReceitaDespesaChart`, `ComposicaoDespesasChart`,
  os quatro indicadores percentuais mensais e `DespesasPorCategoriaComposicao` DEVEM
  estar implementados com Recharts, sem nenhum componente SVG próprio remanescente
  para esses gráficos.
- [ ] (RF02) `VariacaoCategoriaList` e `DivergenciaProjecaoList` DEVEM ser gráficos
  de barra Recharts, não listas HTML.
- [ ] (RF03) `SaldoDestaqueCard` e `AcumuladoAnoCard` DEVEM continuar como cards de
  número único, sem gráfico.
- [ ] (RF04) `lib/queries/projecao.ts`, `lib/actions/` e o contrato de
  `GET /api/projecao` NÃO DEVEM ter nenhuma alteração.
- [ ] (RF05) Nenhum gráfico DEVE usar cor fora da paleta zinc já definida no
  projeto.
- [ ] (RF06) SE um gráfico não tiver dado no horizonte, ENTÃO DEVE exibir a mesma
  mensagem de estado vazio já usada antes, sem quebrar o layout.
- [ ] (RF07) Todo gráfico DEVE exibir tooltip com rótulo e valor formatado ao passar
  o mouse sobre um item.

## Plano de implementação

1. Instalar `recharts` (`npm install recharts`) e confirmar que não exige
   `--legacy-peer-deps` com `react@19.2.4` (RNF01).
2. Migrar `SaldoProjetadoChart` e `ReceitaDespesaChart` para Recharts
   (`LineChart`/`AreaChart`, `BarChart`), preservando cores e estado vazio.
3. Migrar `ComposicaoDespesasChart` (barras empilhadas) e `PercentualMensalChart`
   (reaproveitado nos 4 indicadores percentuais) para Recharts.
4. Migrar `DespesasPorCategoriaComposicao`, resolvendo o pivô de dados (lista por
   mês → formato largo por categoria) dentro do próprio componente.
5. Migrar `VariacaoCategoriaList` e `DivergenciaProjecaoList` para `BarChart`,
   preservando a regra de cor (alerta quando o valor é positivo/acima da média) e
   expondo o valor em R$ no tooltip (RF07, mitigação do risco de legibilidade).
6. Remover o código SVG próprio substituído (sem deixar os dois padrões
   coexistindo, conforme decisão do usuário).
7. Verificar manualmente (sem testes automatizados, ver Restrições do PRD): cada
   gráfico migrado exibe os mesmos números da implementação anterior; nenhuma cor
   fora da paleta zinc aparece; tooltip funciona em todos; estado vazio (sem
   transação materializada) não quebra o layout em nenhum gráfico.

## Skills relacionadas

- `.agents/skills/arquitetura/` — componentes de apresentação em
  `components/dashboard/`, sem tocar em Route Handlers/queries.
- `.agents/skills/convencoes/` — nomenclatura dos componentes mantida.
- `.agents/skills/projecao-financeira/` — nenhuma mudança nesta spec, mas os
  componentes migrados continuam consumindo `buscarResumoMensal` sem alterá-la
  (RF04).
- `.agents/skills/tecnologias/tremor/` — desatualizada após esta spec; recomenda-se
  revisão via `sdd-enhance` (ver ADR-001).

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
