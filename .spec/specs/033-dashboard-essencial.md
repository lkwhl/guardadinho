# Spec 033 — Dashboard essencial: pago, a pagar, sobra e dívidas

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia.

| Campo | Valor |
|-------|-------|
| ID | 033 |
| Slug | `dashboard-essencial` |
| Status | Concluída |
| Criada em | 2026-10-14 |
| Atualizada em | 2026-10-14 |
| Responsável | Usuário (dono do produto) |

Origem: GitHub Project "Guardadinho" — issue #2 (Refatorar dashboard).

## Objetivo

Substituir o dashboard atual — quatro abas com informações que o usuário não usa —
por uma página única que responde só às perguntas que importam: quanto paguei este
mês, quanto vou pagar no próximo mês e nos próximos 12, quanto sobrou nos meses
anteriores, para onde vai o dinheiro (por categoria), como a sobra evolui e como
estão as dívidas. Mantém o objetivo do PRD de planejar o futuro, agora com o passado
recente lado a lado.

## Contexto

- Hoje `src/app/(dashboard)/page.tsx` tem hero (saldo projetado + reserva) e 4 abas
  (Visão geral, Projeção, Categorias & dívidas, Contas) com ~18 componentes em
  `src/components/dashboard/` alimentados por `GET /api/projecao` (12 meses, duas
  chamadas), `GET /api/dashboard/fluxo-caixa` (que recalcula os mesmos 12 meses) e
  `GET /api/dividas`.
- Não existe histórico de meses anteriores: o horizonte sempre começa no mês atual
  (spec 019, ADR-071) e `GET /api/projecao` limita `meses ≤ 12`.
- Já existem peças reaproveitáveis: donut por categoria com agrupamento em 6 fatias
  (`DespesasCategoriaPizza`, `paleta-categorica.ts`), `LineChart` de saldo
  (`SaldoProjetadoChart`), lista de quitação de dívidas (`DividasQuitacaoList`) e
  `listarDividasComStatus`.
- A spec 032 introduz `categories.subtipo` e `dividas.parcelas_pagas_ajuste`; o
  painel de dívidas desta spec usa as parcelas pagas já com o ajuste.
- "Pago" = `transactions.pago = true`; "projetado/a pagar" = `pago = false`
  (critério efetivamente usado no código, `src/lib/queries/projecao.ts`).

## Escopo

**Dentro do escopo**
- Dashboard em página única, sem abas, com os blocos: Mês atual, Próximo mês,
  Próximos 12 meses, Histórico dos últimos 12 meses, Distribuição por categoria,
  Evolução da sobra, Painel de dívidas.
- Endpoint de leitura consolidado para o dashboard cobrindo 12 meses anteriores +
  mês atual + 12 meses seguintes.
- Remoção dos componentes, hooks e endpoints que deixarem de ter uso.

**Fora do escopo**
- Reserva/meta de reserva no dashboard (vai para o futuro módulo Investimentos,
  issue #4); a tabela `configuracao_reserva` e seus dados ficam intocados.
- Comprometido × livre, variação por categoria vs. média móvel, divergência de
  projeção, ranking de contas, receita × despesa, composição fixa/variável,
  acumulado do ano — removidos sem substituto.
- Distribuição por subtipo (pode vir em análises futuras; aqui é por categoria).
- Filtros de período customizáveis, seletor de horizonte, exportação.
- Materialização automática ao abrir o dashboard (continua removida, ADR-069).
- Mudanças em Dia a dia, Transações ou na forma de marcar como pago.
- Considerar o ajuste de parcelas (spec 032) como fluxo de caixa: ele só entra no
  painel de dívidas, nunca no histórico/sobra.

## Histórias de usuário

- **HU01** — Como usuário, quero ver quanto já paguei, quanto falta pagar e quanto
  deve sobrar no mês atual, para saber como estou neste mês.
- **HU02** — Como usuário, quero ver quanto vou pagar no próximo mês e nos próximos
  12 meses, para me planejar.
- **HU03** — Como usuário, quero ver quanto paguei e quanto sobrou em cada um dos
  últimos 12 meses, para acompanhar meu histórico real.
- **HU04** — Como usuário, quero ver a distribuição das despesas por categoria no mês
  atual, nos próximos 12 e nos últimos 12 meses, para entender para onde vai o
  dinheiro.
- **HU05** — Como usuário, quero um gráfico de linha da sobra mês a mês (passado e
  futuro), para ver a tendência.
- **HU06** — Como usuário, quero um painel de dívidas com quitadas, tempo até quitar,
  valores por dívida, total do mês e montante quitado, para acompanhar meu
  endividamento.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário autenticado | Visualiza o dashboard (somente leitura) |

## Requisitos Funcionais (EARS)

Definições usadas em todos os RF:
- **Receita do mês** = Σ `valor_liquido ?? valor` das transações `tipo = receita` com
  `mes_referencia` do mês (todas as categorias/subtipos).
- **Despesa do mês** = Σ `valor` das transações `tipo = despesa` do mês (dívidas,
  contas recorrentes e avulsas).
- **Realizado** = considera só `pago = true`. **Previsto** = considera `pago = true` e
  `pago = false`.
- **Sobra** = Receita − Despesa (no recorte realizado ou previsto, conforme o RF).

- **RF01** (HU01..HU06) — O sistema DEVE exibir o dashboard como uma página única,
  sem abas, na ordem: cards de Mês atual, Próximo mês e Próximos 12 meses;
  Evolução da sobra; Histórico dos últimos 12 meses; Distribuição por categoria;
  Painel de dívidas. _(ubíquo)_
- **RF02** (HU01) — O sistema DEVE exibir no card Mês atual: total pago (despesa
  realizada), total a pagar (despesas com `pago = false`) e sobra prevista do mês
  (receita prevista − despesa prevista). _(ubíquo)_
- **RF03** (HU02) — O sistema DEVE exibir no card Próximo mês o total de despesas
  previstas do mês seguinte ao atual. _(ubíquo)_
- **RF04** (HU02) — O sistema DEVE exibir no card Próximos 12 meses a soma das
  despesas previstas do mês seguinte ao atual até 12 meses depois do atual
  (ex.: em out/2026, de nov/2026 a out/2027). _(ubíquo)_
- **RF05** (HU02) — SE um mês futuro não tiver nenhuma transação materializada,
  ENTÃO o sistema DEVE indicar "sem projeção" nesse mês (card Próximo mês e pontos
  futuros do gráfico) em vez de exibir zero como valor real, e o card Próximos 12
  meses DEVE informar quantos dos 12 meses estão sem projeção. _(indesejado)_
- **RF06** (HU03) — O sistema DEVE exibir, para cada um dos 12 meses anteriores ao
  atual, o total pago (despesa realizada), a receita recebida (receita realizada) e
  a sobra realizada. _(ubíquo)_
- **RF07** (HU03) — SE um mês anterior não tiver nenhuma transação confirmada, ENTÃO
  o sistema DEVE exibi-lo como "sem registros", não como sobra zero. _(indesejado)_
- **RF08** (HU04) — O sistema DEVE exibir a distribuição das despesas por categoria
  em um gráfico com seletor de período: "Mês atual" (despesa realizada do mês
  atual), "Próximos 12 meses" (despesa prevista, mesmo intervalo do RF04) e
  "Últimos 12 meses" (despesa realizada, mesmo intervalo do RF06). _(ubíquo)_
- **RF09** (HU04) — QUANDO o usuário trocar o período no seletor da distribuição, o
  sistema DEVE atualizar o gráfico sem nova requisição ao servidor. _(evento)_
- **RF10** (HU04) — ENQUANTO o período selecionado não tiver despesas, o sistema
  DEVE exibir um estado vazio com texto explicativo no lugar do gráfico. _(estado)_
- **RF11** (HU05) — O sistema DEVE exibir um gráfico de linha da sobra mensal cobrindo
  os 12 meses anteriores (sobra realizada), o mês atual e os 12 meses seguintes
  (sobra prevista), distinguindo visualmente o trecho realizado do previsto e
  marcando o mês atual. _(ubíquo)_
- **RF12** (HU06) — O sistema DEVE exibir no painel de dívidas: quantidade de dívidas
  quitadas; montante quitado (Σ parcelas pagas × valor da parcela de todas as
  dívidas, com parcelas pagas incluindo o ajuste da spec 032); e total de parcelas
  de dívidas do mês atual (Σ das transações de dívida do mês atual, pagas ou não).
  _(ubíquo)_
- **RF13** (HU06) — O sistema DEVE listar cada dívida ativa não quitada com: nome,
  parcelas pagas/total, meses até quitar (parcelas restantes), mês previsto de
  quitação, valor total da dívida (total × valor da parcela) e valor restante.
  _(ubíquo)_
- **RF14** (HU06) — ENQUANTO não houver dívidas ativas não quitadas, o sistema DEVE
  exibir no painel um estado vazio, mantendo os indicadores de quitadas e montante
  quitado. _(estado)_
- **RF15** (HU01..HU06) — SE a requisição de dados do dashboard falhar, ENTÃO o
  sistema DEVE exibir mensagem de erro em português com ação "Tentar novamente",
  sem dados parciais incoerentes. _(indesejado)_
- **RF16** — O sistema NÃO DEVE mais exibir no dashboard: abas, card/gráfico de
  reserva e meta, comprometido × livre, receita × despesa, composição fixa/variável,
  variação por categoria, divergência de projeção, ranking de contas, acumulado do
  ano e total de dívidas do horizonte. _(ubíquo)_

## Requisitos Não-Funcionais

- **RNF01** — Herda as restrições do PRD (→ Restrições): sem alvo numérico formal,
  free tier, timezone `America/Sao_Paulo` para definir o mês atual.
- **RNF02** — O carregamento do dashboard DEVE fazer no máximo 2 requisições de dados
  (resumo consolidado + dívidas), contra as 4 atuais (2× projeção, fluxo-caixa,
  dívidas).
- **RNF03** — Todos os cálculos de período (mês atual, ±12) DEVEM ocorrer no servidor
  com base em `mes_referencia`, nunca no relógio do cliente.
- **RNF04** — RLS por `user_id` em todas as leituras; o endpoint novo DEVE usar o
  client Supabase server-side da sessão (skill `seguranca`).
- **RNF05** — Gráficos seguem a paleta e o padrão Recharts existentes (ADR-032,
  `paleta-categorica.ts`), legíveis em mobile (breakpoint 980px, ADR-051).

## Design técnico

- **Endpoint novo** `GET /api/dashboard/resumo` (Route Handler → query em
  `src/lib/queries/`): uma leitura de `transactions` com `mes_referencia` entre
  mês atual − 12 e mês atual + 12, agregação em memória por mês (receita/despesa,
  realizado/previsto, sem projeção) e por categoria para os três períodos (ADR-001).
- **Dívidas**: o dashboard reaproveita `GET /api/dividas` (`listarDividasComStatus`,
  já com ajuste pela spec 032) e calcula no servidor do resumo — ou num campo
  agregado do mesmo endpoint de dívidas — os indicadores de RF12 (quitadas, montante
  quitado); total do mês vem do resumo (transações com `divida_id` do mês atual).
- **Página**: `src/app/(dashboard)/page.tsx` reescrita como página única; hook
  TanStack Query novo para o resumo; seletor de período da distribuição é estado
  local.
- **Reaproveitar/adaptar**: `DespesasCategoriaPizza` (+ `agruparFatias`,
  `paleta-categorica.ts`) para a distribuição; `SaldoProjetadoChart` como base da
  linha de sobra (agora 25 pontos, trecho realizado sólido e previsto tracejado,
  `ReferenceLine` no mês atual); `DividasQuitacaoList` como base da lista de dívidas.
- **Remover** (após confirmar ausência de outros consumidores): componentes de
  `src/components/dashboard/` sem uso; `GET /api/dashboard/fluxo-caixa`,
  `use-fluxo-caixa.ts`, funções `calcularComprometidoLivre`/`calcularReservaProjetada`
  em `projecao.ts`; `GET/PATCH /api/configuracao-reserva`,
  `use-configuracao-reserva.ts`, `lib/actions/configuracao-reserva.ts`; o GET de
  `/api/projecao` e `useResumoMensal` se ficarem sem consumidor (o POST de
  materialização permanece).

### Contratos (API / dados)

Sem mudança de schema.

`GET /api/dashboard/resumo` → `200`:

```json
{
  "mes_atual": "2026-10",
  "meses": [
    {
      "mes_referencia": "2025-10",
      "periodo": "passado",
      "receita_realizada": 9000.0,
      "despesa_realizada": 6200.0,
      "sobra_realizada": 2800.0,
      "receita_prevista": 9000.0,
      "despesa_prevista": 6200.0,
      "sobra_prevista": 2800.0,
      "despesa_a_pagar": 0,
      "despesa_dividas": 1500.0,
      "sem_dados": false
    }
  ],
  "proximos_12": { "despesa_prevista": 74400.0, "meses_sem_projecao": 2 },
  "distribuicao": {
    "mes_atual": [{ "categoria_id": "uuid", "nome": "Aluguel", "valor": 2000.0 }],
    "proximos_12": [],
    "ultimos_12": []
  }
}
```

- `meses` tem 25 itens (12 `passado`, 1 `atual`, 12 `futuro`), ordenados.
- `sem_dados = true` quando o mês não tem transações no recorte relevante
  (confirmadas para `passado`; qualquer transação para `atual`/`futuro`).

Indicadores de dívidas (RF12), anexados à resposta de `GET /api/dividas` ou ao
resumo:

```json
{ "quitadas": 3, "montante_quitado": 18450.0 }
```

### Integrações externas

Nenhuma.

## Dependências

- **Spec 032** (subtipos e `parcelas_pagas_ajuste`) — deve ser implementada antes.
- Specs 019/021/022/029 (decisões atuais do dashboard, revertidas/substituídas aqui).
- Spec 010 (reserva/comprometido — removidos do dashboard).
- Spec 028 (Arquivo — dívidas quitadas continuam lá).

## Decisões técnicas (ADRs)

### ADR-001 — Endpoint consolidado `GET /api/dashboard/resumo`, sem estender `/api/projecao` (atende: RF02–RF11, RNF02)
- **Contexto:** o dashboard novo precisa de 25 meses (passado + futuro) em recortes
  realizado/previsto; `/api/projecao` limita 12 meses, começa no mês atual e
  carrega campos que deixam de ser usados.
- **Decisão:** novo endpoint de leitura, uma query de `transactions` no intervalo e
  agregação em memória (mesmo princípio do ADR-029 do PRD).
- **Motivo:** contrato enxuto e específico; uma requisição. Descartadas: estender
  `/api/projecao` com `meses` negativos/25 (mudaria contrato usado pelo Simulador e
  pela materialização); várias chamadas do client (mais requisições, cálculos de
  período no cliente).
- **Consequências:** `buscarResumoMensal` pode ficar sem uso no dashboard; reavaliar
  remoção conforme consumidores restantes.

### ADR-002 — Sobra e "quanto paguei" consideram todas as receitas e todas as despesas (atende: RF02, RF06, RF11)
- **Contexto:** a issue menciona "(dívidas + contas recorrentes) − pagamento".
- **Decisão:** por escolha do usuário, receita = todas as receitas líquidas; despesa
  = todas as despesas, inclusive avulsas.
- **Motivo:** reflete o dinheiro real que sobra. Descartadas: só receitas de subtipo
  Pagamento; só dívidas + recorrentes (esconderia gastos avulsos).
- **Consequências:** a sobra do dashboard é equivalente ao saldo receita − despesa,
  agora separada em realizado/previsto.

### ADR-003 — Histórico e trecho passado usam só o realizado (atende: RF06, RF07, RF11)
- **Contexto:** meses passados podem ter projeções nunca confirmadas
  (`pago = false`).
- **Decisão:** para meses anteriores, considerar apenas `pago = true`.
- **Motivo:** histórico deve mostrar o que de fato aconteceu. Descartado: incluir
  previstos não pagos no passado (inflaria despesas que podem nunca ter ocorrido).
- **Consequências:** projeções esquecidas em meses passados não aparecem — podem ser
  limpas em Gerenciar projeções (spec 017).

### ADR-004 — Remoção de componentes e endpoints órfãos, mantendo `configuracao_reserva` no banco (atende: RF16)
- **Contexto:** a maior parte do dashboard atual deixa de ser exibida.
- **Decisão:** apagar código sem consumidor (componentes, hooks, `fluxo-caixa`,
  `configuracao-reserva` API/hook/action); manter tabela e dados.
- **Motivo:** escolha do usuário; evita código morto. Tabela preservada para o
  módulo Investimentos (issue #4). Descartado: manter código sem uso.
- **Consequências:** reverte, no que toca ao dashboard, ADR-046/047/050/064/076/077/
  079 do PRD — registrar via `sdd-exec`.

### ADR-005 — Montante quitado inclui o ajuste de parcelas e não entra na sobra (atende: RF12)
- **Contexto:** spec 032 permite parcelas pagas fora do app, sem transações.
- **Decisão:** painel de dívidas usa parcelas pagas com ajuste; histórico/sobra usam
  só `transactions`.
- **Motivo:** o painel mostra o estado da dívida; o histórico mostra o caixa real.
  Descartado: somar o ajuste ao histórico (inventaria pagamentos em meses
  indefinidos).
- **Consequências:** montante quitado pode ser maior que a soma das despesas de
  dívida no histórico — esperado.

## Riscos e trade-offs

- Leitura de 25 meses de transações numa query → volume pessoal baixo (centenas de
  linhas); se crescer, paginar ou agregar no banco.
- Remover código compartilhado por engano (ex.: `buscarResumoMensal` usado pelo
  Simulador) → checar consumidores com busca antes de apagar; lint/typecheck
  pegam imports quebrados.
- Usuários com dados só no futuro (sem histórico) veem histórico vazio → estado
  "sem registros" explícito (RF07).

## Critérios de aceitação

- [ ] (RF01, RF16) O dashboard não tem abas nem card/gráfico de reserva; mostra
  apenas os blocos de RF01, na ordem.
- [ ] (RF02) Em out/2026 com R$ 3.000 de despesas pagas, R$ 1.000 a pagar e
  R$ 9.000 de receitas: o card mostra pago R$ 3.000, a pagar R$ 1.000 e sobra
  prevista R$ 5.000.
- [ ] (RF03, RF04) Em out/2026, Próximo mês soma as despesas de nov/2026 e Próximos
  12 meses soma nov/2026–out/2027.
- [ ] (RF05) Com projeção materializada só até mar/2027, Próximos 12 meses informa 7
  meses sem projeção e o gráfico mostra esses meses como "sem projeção".
- [ ] (RF06) O histórico lista out/2025–set/2026 com pago, receita recebida e sobra,
  contando só transações confirmadas.
- [ ] (RF07) Um mês passado sem transações confirmadas aparece como "sem registros".
- [ ] (RF08, RF09) Trocar o seletor entre os três períodos muda o donut sem nova
  requisição (verificável na aba Network).
- [ ] (RF10) Período sem despesas mostra estado vazio.
- [ ] (RF11) O gráfico de linha tem 25 pontos, trecho passado com estilo distinto do
  futuro e marcação do mês atual.
- [ ] (RF12) Com uma dívida 6/12 de R$ 500 (5 pagas via ajuste) e uma quitada 10/10
  de R$ 300, o painel mostra 1 quitada e montante quitado R$ 6.000.
- [ ] (RF13) A dívida 6/12 aparece com 6 meses até quitar, valor total R$ 6.000 e
  restante R$ 3.000.
- [ ] (RF14) Sem dívidas ativas, o painel mostra estado vazio e mantém quitadas e
  montante quitado.
- [ ] (RF15) Com o endpoint falhando, aparece mensagem em português e botão "Tentar
  novamente".
- [ ] (RNF02) O carregamento do dashboard dispara no máximo 2 requisições de dados.
- [ ] `npm run lint` e `npm run typecheck` passam, sem imports órfãos.

## Plano de implementação

1. Query + Route Handler `GET /api/dashboard/resumo` (25 meses, realizado/previsto,
   distribuição nos 3 períodos, próximos 12 com meses sem projeção).
2. Indicadores de dívidas (quitadas, montante quitado) no endpoint de dívidas ou no
   resumo.
3. Hook TanStack Query do resumo.
4. Componentes: cards (mês atual, próximo, 12 meses), linha de sobra, tabela de
   histórico, donut com seletor, painel de dívidas.
5. Reescrever `src/app/(dashboard)/page.tsx` como página única com estados de
   carregamento, vazio e erro.
6. Remover componentes, hooks, endpoints e funções órfãs (checando consumidores).
7. Validar critérios manualmente; lint + typecheck.

## Skills relacionadas

- `.agents/skills/projecao-financeira/` — definição de realizado/previsto e meses
  sem projeção.
- `.agents/skills/arquitetura/` — Route Handler de leitura + query em `src/lib/queries/`.
- `.agents/skills/tecnologias/recharts/` — donut, linha com trecho tracejado e
  `ReferenceLine`.
- `.agents/skills/tecnologias/tanstack/` — hook do resumo, estados de loading/erro.
- `.agents/skills/seguranca/` — client server-side com RLS.
- `.agents/skills/convencoes/` — nomes snake_case no contrato, formatação pt-BR.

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
