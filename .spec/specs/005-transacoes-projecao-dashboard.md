# Spec 005 — Transações, projeção financeira e dashboard

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia.

| Campo | Valor |
|-------|-------|
| ID | 005 |
| Slug | `transacoes-projecao-dashboard` |
| Status | Concluída |
| Criada em | 2026-07-06 |
| Atualizada em | 2026-07-06 |
| Responsável | Usuário (dono do produto) |

## Objetivo

Entregar o objetivo central do Guardadinho (PRD → Objetivo): dado o que o
usuário já cadastrou (regras recorrentes, fontes de renda, configuração
tributária), materializar em `transactions` a projeção dos próximos meses
e mostrar quanto vai sobrar ou faltar — incluindo simular um "salário
desejado" hipotético sem precisar alterar o cadastro real de fonte de
renda.

## Contexto

As specs 001–004 entregaram autenticação, sidebar, e os três cadastros de
domínio (categorias, regras recorrentes, fontes de renda, configuração
tributária) — mas `/` (dashboard) e `/transacoes` seguem como placeholder,
apontando explicitamente para "uma próxima spec". Esta é essa spec: fecha o
ciclo materializando dados reais a partir do que já foi cadastrado.

A spec 004 corrigiu o modelo de renda PJ (pró-labore derivado da nota
fiscal, distribuição de lucros como resto) e documentou a fórmula de
cálculo (RF05 daquela spec) exatamente para esta spec consumir — esta é a
primeira implementação real desse cálculo.

O usuário confirmou que **não** quer lançar transações avulsas do dia a
dia — só o que a recorrência (regras + fontes de renda) já gera. Para
contas variáveis (RF03 do PRD) e a variação de gastos vs média móvel
(RF06 do PRD) funcionarem com o tempo, é preciso um jeito de confirmar que
uma transação **gerada** realmente aconteceu (e ajustar o valor, se
diferente) — sem isso, nunca haveria histórico real algum no sistema.

## Escopo

**Dentro do escopo**
- Motor de projeção (`POST /api/projecao`): materializa de 1 a 12 meses a
  partir de um mês inicial, para regras recorrentes ativas e fontes de
  renda ativas (ou um "cenário" hipotético informado na requisição).
- Cálculo da receita líquida (pró-labore líquido + distribuição de
  lucros) por transação de receita, aplicando a fórmula da spec 004 e a
  `pj_tax_config` vigente no `mes_referencia` de cada transação.
- Estimativa de despesa variável pela média das últimas 3 transações reais
  da mesma `recurring_rule` (RF03 do PRD), pulando com aviso explícito a
  regra que ainda não tem histórico algum.
- "Cenário": campo opcional no pedido de projeção (valor bruto de nota
  fiscal hipotético + categoria de receita) que substitui as fontes de
  renda cadastradas só naquela execução.
- Tela `/transacoes`: lista transações (reais e geradas) por mês, ação de
  gerar projeção, ação de marcar uma transação gerada como paga (ajustando
  o valor, se preciso), e exclusão de transação gerada ainda não paga.
- Dashboard `/`: saldo projetado por mês e variação de gastos por
  categoria vs média móvel de 3 meses, em componentes de gráfico próprios
  (sem lib externa — ver ADR-006).
- `income_sources` ganha `categoria_id` (obrigatória), preenchendo a
  lacuna de que toda `transaction` precisa de uma categoria.

**Fora do escopo**
- Lançamento de transações avulsas do dia a dia (ex: um café, uma corrida
  de app) — decisão explícita do usuário; só entram transações originadas
  de `recurring_rules`/`income_sources` (geradas) ou confirmadas a partir
  delas (marcadas como pagas).
- Cenários salvos/nomeados ou comparação lado a lado de múltiplos
  cenários — o cenário é um parâmetro efêmero da requisição, não uma
  entidade persistida (ver ADR-001).
- Editar a data/`mes_referencia` de uma transação ao marcá-la como paga —
  só o valor é editável (ver ADR-004).
- Auditoria (log de quem/o quê/quando) — spec futura própria, já
  registrada como fora de escopo desde a spec 003.
- Multi-moeda, integração bancária automática — fora do escopo do produto
  (PRD → Escopo).
- Reabrir/editar uma transação já marcada como paga, ou uma vigência de
  `pj_tax_config` já fechada — imutabilidade já estabelecida (RF05 do PRD,
  ADR-005 da spec 003).

## Histórias de usuário

- **HU01** — Como usuário PJ, quero materializar minhas despesas
  recorrentes e receita em transações futuras, para visualizar quanto vou
  ter sobrando ou faltando nos próximos meses. _(PRD HU05)_
- **HU02** — Como usuário, quero simular um "salário desejado" (valor
  bruto de nota fiscal hipotético) na hora de gerar a projeção, para ver o
  impacto sem alterar meus cadastros reais de fonte de renda.
- **HU03** — Como usuário, quero confirmar que uma transação gerada
  realmente aconteceu, corrigindo o valor se for diferente do projetado,
  para manter um histórico real que alimenta a estimativa de contas
  variáveis e a variação de gastos.
- **HU04** — Como usuário, quero ver um dashboard com o saldo projetado
  por mês e a variação de gastos por categoria, para planejar meu próximo
  passo financeiro com antecedência. _(PRD HU06)_
- **HU05** — Como usuário, quero poder desfazer uma transação gerada por
  engano (ex: testei um cenário), para não poluir minha projeção com dados
  que não refletem o que realmente vou fazer.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário autenticado (único usuário da V1) | Solicita projeções, confirma transações geradas, consulta o dashboard |

## Requisitos Funcionais (EARS)

- **RF01** (HU01) — QUANDO o usuário solicitar a projeção informando de 1
  a 12 meses a partir de um mês inicial, o sistema DEVE materializar em
  `transactions` (`pago = false`, `origem = 'gerado'`) uma entrada por
  `recurring_rule` ativa e uma entrada de receita por mês do intervalo,
  sem duplicar entradas já materializadas para o mesmo mês/regra ou
  mês/fonte de renda. _(evento — PRD RF02)_
- **RF02** (HU01) — SE o mês inicial solicitado for anterior ao mês atual,
  ENTÃO o sistema DEVE recusar a solicitação. _(indesejado)_
- **RF03** (HU01) — QUANDO uma `recurring_rule` ativa tiver
  `tipo_valor = fixo`, o sistema DEVE usar `valor_fixo` como valor da
  transação gerada. _(evento)_
- **RF04** (HU01) — QUANDO uma `recurring_rule` ativa tiver
  `tipo_valor = variavel`, o sistema DEVE estimar o valor pela média das
  últimas 3 `transactions` reais (`pago = true`) da mesma regra. _(evento
  — PRD RF03)_
- **RF05** (HU01) — SE uma `recurring_rule` variável não tiver nenhuma
  `transaction` real associada, ENTÃO o sistema DEVE pular a geração
  daquela regra para o mês corrente da materialização e reportar um aviso
  explícito na resposta, sem bloquear a geração das demais regras/fontes.
  _(indesejado)_
- **RF06** (HU01) — QUANDO o usuário não informar um cenário, o sistema
  DEVE gerar a receita do mês a partir das `income_sources` ativas.
  _(evento)_
- **RF07** (HU02) — QUANDO o usuário informar um cenário (valor bruto de
  nota fiscal + categoria de receita) ao solicitar a projeção, o sistema
  DEVE usar esse valor como única receita da execução, ignorando as
  `income_sources` cadastradas nela. _(evento)_
- **RF08** (HU01, HU02) — O sistema DEVE calcular, para cada transação de
  receita gerada (por fonte cadastrada ou por cenário), `valor` igual ao
  valor bruto da nota fiscal e `valor_liquido` igual à soma do pró-labore
  líquido com a distribuição de lucros, aplicando a `pj_tax_config`
  vigente no `mes_referencia` daquela transação (fórmula RF05 da spec
  004). _(ubíquo)_
- **RF09** (HU01) — O sistema DEVE calcular o detalhamento (INSS, Simples
  Nacional, pró-labore líquido, distribuição de lucros) de uma transação
  de receita a partir de `valor` e da `pj_tax_config` vigente no
  `mes_referencia` dela, sem persistir esses valores como colunas
  adicionais em `transactions`. _(ubíquo)_
- **RF10** (HU03) — O sistema DEVE permitir marcar uma transação gerada
  (`pago = false`) como paga, opcionalmente ajustando o valor. _(evento)_
- **RF11** (HU03) — QUANDO o valor for ajustado ao marcar uma transação de
  receita como paga, o sistema DEVE recalcular `valor_liquido` usando a
  `pj_tax_config` vigente no `mes_referencia` da transação. _(evento)_
- **RF12** (HU05) — O sistema DEVE permitir excluir uma transação gerada
  que ainda não foi marcada como paga. _(ubíquo)_
- **RF13** (HU05) — SE o usuário tentar excluir uma transação já marcada
  como paga, ENTÃO o sistema DEVE recusar a exclusão. _(indesejado)_
- **RF14** (HU01, HU03) — O sistema DEVE listar as transações (reais e
  geradas) de um mês selecionado na tela de transações. _(ubíquo)_
- **RF15** (HU01) — O sistema DEVE associar toda `income_source` a uma
  categoria (`categoria_id`), usada na transação de receita gerada a
  partir dela. _(ubíquo)_
- **RF16** (HU04) — O sistema DEVE exibir, no dashboard, o saldo
  projetado por mês (receita líquida − despesas) para o horizonte de
  meses já materializado. _(ubíquo — PRD RF06)_
- **RF17** (HU04) — O sistema DEVE exibir, no dashboard, a variação
  percentual de gastos por categoria comparando o mês mais recente com a
  média móvel dos 3 meses anteriores de transações reais. _(ubíquo — PRD
  RF06)_

## Requisitos Não-Funcionais

- **RNF01** — O cálculo de `valor_liquido` e do detalhamento de uma
  transação DEVE sempre usar a `pj_tax_config` vigente no `mes_referencia`
  daquela transação (nunca a vigência vigente no momento do cálculo),
  garantindo que mudanças futuras na configuração tributária não alterem
  transações já existentes (RF05 do PRD).
- **RNF02** — A materialização de projeção DEVE ser implementada como
  Route Handler explícito (`POST /api/projecao`), nunca como trigger,
  view materializada ou cron job (ADR-001 do PRD).
- **RNF03** — Toda data e `mes_referencia` usados na materialização e na
  agregação do dashboard DEVEM considerar o timezone `America/Sao_Paulo`
  (RNF03 do PRD).
- **RNF04** — Toda validação de entrada (formulário de projeção,
  confirmação de pagamento) DEVE usar um schema zod compartilhado entre
  formulário e Route Handler (RNF02 do PRD).

## Design técnico

Segue o padrão arquitetural já usado nas specs 002/003/004, com um
adendo: a materialização é uma função pura de negócio (não um simples
CRUD), conforme a skill `projecao-financeira` e o exemplo já documentado
na skill `arquitetura`.

- `lib/schemas/projecao.schema.ts` — schema do body de
  `POST /api/projecao` (`meses`, `mes_inicial?`, `cenario?`).
- `lib/schemas/transacao.schema.ts` — schema de leitura de `transactions`
  e do body de confirmação de pagamento (`PATCH /api/transacoes/[id]`).
- `lib/actions/materializar-projecao.ts` — função pura que, dado
  `mes_inicial`/`meses`/`cenario?`, materializa as `transactions` de
  despesa (regras ativas) e receita (fontes ativas ou cenário),
  verificando duplicidade antes de inserir (RF01) e coletando avisos de
  regras variáveis sem histórico (RF05).
- `lib/actions/calcular-receita-liquida.ts` — função pura que aplica a
  fórmula da spec 004 (`inss`, `simples`, `distribuicao_lucros`,
  `prolabore_liquido`) a partir de um valor bruto e da `pj_tax_config`
  vigente num `mes_referencia` — reutilizada tanto na materialização
  quanto no detalhamento exibido na tela (RF09) e na confirmação de
  pagamento (RF11).
- `lib/queries/transacoes.ts` — `listarTransacoesPorMes(mes_referencia)`.
- `lib/queries/projecao.ts` — `buscarResumoMensal()`: saldo projetado por
  mês e variação por categoria vs média móvel de 3 meses, a partir das
  `transactions` já materializadas (leitura simples, sem recalcular nada
  — RF16/RF17).
- `lib/actions/transacoes.ts` — `marcarComoPaga(id, valor?)` e
  `excluirTransacaoGerada(id)` (RF10–RF13).
- `app/api/projecao/route.ts` — `POST` (materializa) e `GET` (resumo do
  dashboard, `buscarResumoMensal`).
- `app/api/transacoes/route.ts` — `GET` (lista por mês).
- `app/api/transacoes/[id]/route.ts` — `PATCH` (marcar como paga) e
  `DELETE` (excluir gerada não paga).
- `hooks/use-projecao.ts`, `hooks/use-transacoes.ts` — TanStack Query.
- `components/transacoes/` — tabela (TanStack Table) por mês, dialog
  "Gerar projeção" (meses + cenário opcional), ação de confirmar
  pagamento e de excluir.
- `components/dashboard/` — gráfico de linha e de barras próprios (SVG,
  sem lib externa — ADR-006) do saldo projetado por mês e da variação por
  categoria.

Para o cenário (RF07), como não há `income_source_id` associado, a
verificação de duplicidade (RF01) usa a chave
`mes_referencia + tipo = 'receita' + income_source_id IS NULL + origem = 'gerado'`
em vez de `income_source_id`.

### Contratos (API / dados)

**`POST /api/projecao`** → body:
```json
{
  "meses": 6,
  "mes_inicial": "2026-08",
  "cenario": { "valor_bruto": 8000, "categoria_id": "uuid-da-categoria" }
}
```
(`mes_inicial` opcional, padrão o mês atual; `cenario` opcional) →
`201 { "transacoes_criadas": 12, "avisos": ["Regra \"Luz\" sem histórico real — pulada em 2026-08"] }`

**`GET /api/projecao?meses=6`** → `200 { "saldo_por_mes": [{ "mes_referencia": "2026-08", "saldo": 3200.50 }], "variacao_por_categoria": [{ "categoria_id": "...", "categoria_nome": "Luz", "variacao_percentual": 0.12 }] }`

**`GET /api/transacoes?mes=2026-08`** → `200 Transacao[]` (cada item já inclui o detalhamento de receita calculado em memória, quando aplicável: `inss`, `simples`, `prolabore_liquido`, `distribuicao_lucros`)

**`PATCH /api/transacoes/[id]`** → body `{ "valor"?: 1250.00 }` → `200 Transacao` (`pago = true`; se receita e `valor` informado, `valor_liquido` recalculado)

**`DELETE /api/transacoes/[id]`** → `200 { ok: true }`; `409` se `pago = true`

Modelo de dados: `transactions` segue exatamente o PRD (nenhuma coluna
nova). `income_sources` ganha `categoria_id`:

```sql
alter table income_sources
  add column categoria_id uuid references categories(id);

-- preencher categoria_id de fontes já cadastradas antes do passo seguinte
update income_sources set categoria_id = '<uuid da categoria de receita>'
  where categoria_id is null;

alter table income_sources
  alter column categoria_id set not null;
```

### Integrações externas

Nenhuma — mesma superfície das specs anteriores (Supabase Postgres + Auth
+ RLS).

## Dependências

- Spec 003 (`003-regras-fontes-tributos.md`, Concluída) — CRUDs de
  `recurring_rules`, `income_sources`, `pj_tax_config` consumidos aqui.
- Spec 004 (`004-prolabore-distribuicao-lucros.md`, Concluída) — fórmula
  de cálculo da receita líquida (RF05 daquela spec), implementada nesta.
- `.agents/skills/projecao-financeira/` — regras de materialização,
  estimativa de variável e cálculo de saldo (base direta desta spec).

## Decisões técnicas (ADRs)

### ADR-001 — Cenário como parâmetro efêmero da requisição, não uma entidade persistida (atende: RF07)
- **Contexto:** o usuário quer simular "e se eu ganhasse X" sem
  necessariamente ter uma fonte de renda cadastrada, sem precisar de uma
  camada de "cenários salvos/nomeados".
- **Decisão:** cenário é só um campo opcional do body de
  `POST /api/projecao` (`valor_bruto` + `categoria_id`); quando presente,
  ignora `income_sources` ativas para aquela execução e gera
  `transactions` normalmente (`origem = 'gerado'`, `income_source_id`
  nulo).
- **Motivo:** decisão do usuário — evita construir um sistema de
  gerenciamento de cenários (nomear, salvar, comparar) quando o pedido
  real é testar um valor hipotético rapidamente.
- **Consequências:** não é possível comparar múltiplos cenários salvos
  lado a lado nesta versão; para simular outro valor, o usuário exclui as
  transações geradas do cenário anterior (ainda não pagas, RF12) e roda de
  novo.

### ADR-002 — Receita líquida como transação única, sem colunas novas para o detalhamento (atende: RF08, RF09)
- **Contexto:** pró-labore líquido e distribuição de lucros (spec 004)
  juntos formam o valor líquido recebido, mas são conceitualmente dois
  números.
- **Decisão:** uma única `transaction` por mês por fonte (ou cenário),
  `valor` = bruto, `valor_liquido` = soma dos dois. O detalhamento (INSS,
  Simples, split pró-labore/distribuição) é uma função pura de leitura,
  recalculada a partir de `valor` + `pj_tax_config` vigente no
  `mes_referencia`, nunca persistida.
- **Motivo:** evita duplicar dado 100% derivável, e mantém o schema de
  `transactions` estável, sem colunas específicas de um cálculo que pode
  evoluir.
- **Consequências:** todo lugar que exibe o detalhamento (tela de
  transações, dashboard) depende de `calcular-receita-liquida.ts` estar
  correto e de sempre buscar a vigência do `mes_referencia`, nunca a atual
  (RNF01) — reforça a importância de `lib/actions/calcular-receita-liquida.ts`
  ser a única implementação da fórmula, reusada em todo lugar.

### ADR-003 — `recurring_rule` variável sem histórico é pulada com aviso, não bloqueia a execução inteira (atende: RF05)
- **Contexto:** a skill `projecao-financeira` documenta lançar um erro
  explícito quando não há histórico para calcular a média de uma regra
  variável; era preciso decidir se isso interrompe toda a materialização
  ou só aquela regra.
- **Decisão:** a materialização continua para as demais regras/fontes; a
  regra sem histórico é omitida daquele mês e reportada como aviso na
  resposta do endpoint (`avisos: string[]`).
- **Motivo:** falha parcial é preferível a bloquear todo o processo por
  causa de uma única regra nova sem histórico — o usuário ainda quer ver
  a projeção do resto.
- **Consequências:** o usuário precisa confirmar manualmente ao menos uma
  transação real daquela regra (RF10, HU03) antes que ela apareça nas
  projeções futuras.

### ADR-004 — "Marcar como paga" edita só o valor, nunca a data (atende: RF10, RF11)
- **Contexto:** era preciso decidir o que fica editável ao confirmar uma
  transação gerada.
- **Decisão:** só o campo `valor` é editável; `data` e `mes_referencia`
  permanecem os originalmente gerados.
- **Motivo:** decisão do usuário — mantém a integridade do agrupamento
  mensal (`mes_referencia`) usado por toda a lógica de projeção/variação,
  evitando o risco de derivar o mês a partir de uma data editável (skill
  `database`, bug de fuso horário).
- **Consequências:** se o pagamento realmente ocorreu em outro mês, o
  usuário não tem como refletir isso nesta versão — fica para uma spec
  futura, se necessário.

### ADR-005 — `income_sources` ganha `categoria_id` obrigatória, mesmo padrão de `recurring_rules` (atende: RF15)
- **Contexto:** `transactions.categoria_id` é obrigatória no PRD, mas
  `income_sources` não tinha vínculo com categoria.
- **Decisão:** adicionar `categoria_id` (FK not null) a `income_sources`;
  para o cenário (sem `income_source` cadastrado), o próprio formulário de
  gerar projeção pede a categoria de receita.
- **Motivo:** reaproveita o padrão já usado em `recurring_rules` em vez de
  criar uma exceção (categoria opcional só pra receita, ou uma categoria
  fixa hardcoded).
- **Consequências:** exige `ALTER TABLE` manual e preencher
  `categoria_id` das `income_sources` já cadastradas antes de tornar a
  coluna `NOT NULL` (ver Riscos).

### ADR-006 — Gráficos do dashboard como componentes próprios, sem Tremor (atende: RF16, RF17)
- **Contexto:** o PRD (Stack técnica) previa Tremor para os gráficos do
  dashboard, e esta spec originalmente especificava `AreaChart`/`BadgeDelta`
  do Tremor (skill `tecnologias/tremor`). Ao iniciar a implementação
  (`sdd-exec`), `@tremor/react@3.18.7` (única versão publicada) exige
  `react@^18.0.0` como peer dependency — o projeto usa `react@19.2.4` — e a
  instalação falha (`ERESOLVE`).
- **Decisão:** implementar o gráfico de saldo projetado e o de variação
  por categoria como componentes próprios (SVG/CSS), sem lib externa de
  gráficos — mesmo padrão já usado no projeto para `Dialog`, `Select`,
  `Switch`, `Table` e `CurrencyInput` (todos componentes internos, não de
  uma lib de terceiros).
- **Motivo:** decisão do usuário, diante de três alternativas apresentadas
  (usar `--legacy-peer-deps` mesmo assim, trocar por Recharts, ou
  componente próprio) — instalar uma lib nunca testada contra React 19
  seria um risco de quebra silenciosa num dashboard financeiro; um
  componente próprio evita a dependência e mantém consistência com o
  restante do projeto.
- **Consequências:** o PRD (Stack técnica: "Gráficos: Tremor") e a skill
  `.agents/skills/tecnologias/tremor/` ficam desatualizados até serem
  revisados — `sdd-exec` só pode propagar isso para a seção de ADRs do
  PRD, não para a Stack técnica; recomenda-se rodar `sdd-enhance` depois
  para reconciliar ambos. Gráficos mais elaborados no futuro (zoom,
  tooltip avançado) exigiriam mais código próprio ou revisitar esta
  decisão quando houver uma versão de Tremor compatível com React 19.

## Riscos e trade-offs

- **Risco:** sem testes automatizados, a lógica de cálculo tributário e
  de média móvel é a mais arriscada do projeto (já sinalizado na skill
  `projecao-financeira`). → Mitigação: `sdd-exec` deve validar cada
  critério de aceitação por inspeção cuidadosa, com atenção redobrada ao
  cálculo de `valor_liquido` e à vigência usada.
- **Risco:** `income_sources` já cadastradas (specs 003/004) não têm
  `categoria_id` — o `ALTER TABLE` exige um valor por linha antes do
  `NOT NULL`. → Mitigação: o usuário preenche manualmente antes de rodar
  a migration (documentado no Design técnico).
- **Risco:** toda `recurring_rule` variável começa sem nenhuma transação
  real — a primeira materialização sempre vai pular essas regras com
  aviso (RF05), até o usuário confirmar manualmente pelo menos um mês real
  de cada uma. → Mitigação: nenhuma automática — é o comportamento
  esperado (ADR-003); o aviso explícito na resposta orienta o usuário.
- **Risco:** `@tremor/react` é incompatível com React 19 (ADR-006) —
  resolvido optando por componentes de gráfico próprios; documentar em
  memória/PRD para não tentar reintroduzir Tremor sem antes checar suporte
  a React 19.

## Critérios de aceitação

- [ ] (RF01) QUANDO o usuário solicitar projeção de N meses (1–12), o
  sistema DEVE materializar uma transação por regra ativa e por fonte de
  renda ativa em cada mês, sem duplicar entradas já existentes.
- [ ] (RF02) SE o mês inicial for anterior ao mês atual, ENTÃO o sistema
  DEVE recusar a solicitação.
- [ ] (RF03) QUANDO a regra for de valor fixo, o sistema DEVE usar
  `valor_fixo` na transação gerada.
- [ ] (RF04) QUANDO a regra for de valor variável com histórico real, o
  sistema DEVE usar a média das últimas 3 transações reais.
- [ ] (RF05) SE a regra variável não tiver histórico real, ENTÃO o sistema
  DEVE pular essa regra e relatar um aviso, sem interromper as demais.
- [ ] (RF06) QUANDO nenhum cenário for informado, o sistema DEVE usar as
  fontes de renda ativas para gerar a receita do mês.
- [ ] (RF07) QUANDO um cenário for informado, o sistema DEVE usar seu
  valor como única receita da execução, ignorando fontes cadastradas.
- [ ] (RF08) O sistema DEVE calcular `valor` (bruto) e `valor_liquido`
  (pró-labore líquido + distribuição de lucros) de toda transação de
  receita usando a `pj_tax_config` vigente no `mes_referencia` dela.
- [ ] (RF09) O sistema DEVE expor o detalhamento (INSS, Simples,
  pró-labore líquido, distribuição de lucros) de uma transação de receita
  sem persistir esses valores em colunas novas.
- [ ] (RF10) O sistema DEVE permitir marcar uma transação gerada como
  paga, com ajuste opcional do valor.
- [ ] (RF11) QUANDO o valor for ajustado numa transação de receita ao
  confirmá-la, o sistema DEVE recalcular `valor_liquido` com a vigência do
  `mes_referencia`.
- [ ] (RF12) O sistema DEVE permitir excluir uma transação gerada ainda
  não paga.
- [ ] (RF13) SE o usuário tentar excluir uma transação já paga, ENTÃO o
  sistema DEVE recusar a exclusão.
- [ ] (RF14) O sistema DEVE listar as transações de um mês selecionado
  (reais e geradas).
- [ ] (RF15) O sistema DEVE exigir `categoria_id` ao criar/editar uma
  fonte de renda.
- [ ] (RF16) O sistema DEVE exibir o saldo projetado por mês no dashboard
  para o horizonte já materializado.
- [ ] (RF17) O sistema DEVE exibir a variação percentual de gastos por
  categoria vs média móvel de 3 meses no dashboard.

## Plano de implementação

1. Rodar manualmente no Supabase o `ALTER TABLE` de `income_sources`
   (Design técnico), preenchendo `categoria_id` das linhas existentes.
2. Atualizar `lib/schemas/fonte-renda.schema.ts` para incluir
   `categoria_id` obrigatório; ajustar o dialog de fontes de renda para
   selecionar a categoria.
3. Criar `lib/actions/calcular-receita-liquida.ts` (fórmula da spec 004 —
   `inss`, `simples`, `distribuicao_lucros`, `prolabore_liquido`),
   reutilizável por materialização, detalhamento e confirmação de
   pagamento.
4. Criar `lib/schemas/projecao.schema.ts` e
   `lib/actions/materializar-projecao.ts` (RF01–RF09), com verificação de
   duplicidade e coleta de avisos (ADR-003).
5. Criar `app/api/projecao/route.ts` (`POST` materializa, `GET` resumo do
   dashboard via `lib/queries/projecao.ts`).
6. Criar `lib/schemas/transacao.schema.ts`, `lib/queries/transacoes.ts`
   (listagem por mês) e `lib/actions/transacoes.ts` (`marcarComoPaga`,
   `excluirTransacaoGerada`, RF10–RF13).
7. Criar `app/api/transacoes/route.ts` (`GET`) e
   `app/api/transacoes/[id]/route.ts` (`PATCH`/`DELETE`).
8. Criar `hooks/use-projecao.ts` e `hooks/use-transacoes.ts`.
9. Implementar a tela `/transacoes`: seletor de mês, tabela (TanStack
   Table), dialog "Gerar projeção" (meses + cenário opcional), ações de
   confirmar pagamento e excluir.
10. Implementar o dashboard (`/`): gráfico de linha próprio (SVG) do saldo
    projetado e gráfico/tabela de variação por categoria (ADR-006).
11. Verificar manualmente (sem testes automatizados, ver Restrições do
    PRD): materialização sem duplicar, regra variável sem histórico
    gerando aviso, cenário substituindo fontes cadastradas, confirmação
    de pagamento recalculando `valor_liquido`, exclusão bloqueada para
    transação paga, e os números do dashboard batendo com as transações
    geradas.

## Skills relacionadas

- `.agents/skills/projecao-financeira/` — regra central desta spec:
  materialização, estimativa de variável, cálculo de saldo.
- `.agents/skills/database/` — `mes_referencia` para agrupar por mês,
  vigência de `pj_tax_config`, `categoria_id` obrigatória.
- `.agents/skills/arquitetura/` — Route Handlers `projecao`/`transacoes`
  já citados como exemplo nesta skill.
- `.agents/skills/tecnologias/tanstack/` — TanStack Query/Table na tela
  de transações.
- `.agents/skills/seguranca/` — RLS em `transactions`, validação zod do
  body de projeção e confirmação de pagamento.

## Checklist de autorrevisão da spec

- [x] Nenhum marcador `[NECESSITA CLARIFICAÇÃO]` pendente.
- [x] Todo RF é observável, testável e usa um padrão EARS.
- [x] Todo RF rastreia a uma história de usuário; todo critério rastreia a
  um RF.
- [x] "Fora do escopo" está preenchido.
- [x] RNF são mensuráveis (sem termos vagos).
- [x] Critérios de aceitação são verificáveis.
- [x] Toda ADR tem motivo e alternativas descartadas.
- [x] A spec não contém código de produção (descreve o quê/porquê, não o
  como).
- [x] Sem complexidade não justificada (sem "pode vir a precisar").
