# Spec 010 — Dashboard: Projeção de Reserva, Fluxo de Caixa Futuro e Comprometido vs Livre

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia.

| Campo | Valor |
|-------|-------|
| ID | 010 |
| Slug | `dashboard-reserva-fluxo-comprometido` |
| Status | Concluída |
| Criada em | 2026-07-09 |
| Atualizada em | 2026-07-09 |
| Responsável | Usuário (dono do produto) |

## Objetivo

As specs 005-008 entregaram o dashboard atual (saldo por mês, variação de gastos,
indicadores de leitura mensal — carga tributária, poupança, concentração de renda,
confiabilidade). Esta spec adiciona três seções de **planejamento prospectivo** que o
dashboard ainda não tem: quanto o usuário terá guardado se seguir uma meta de reserva,
o que vem pela frente nos próximos 30/60/90 dias (para não ficar no vermelho antes de
receber), e quanto da renda do mês já está comprometido antes de qualquer gasto extra.

## Contexto

O dashboard atual foca em variação de gastos e indicadores retrospectivos/mensais
(spec 007) — não existe hoje nenhuma meta de reserva configurável nem visão diária de
caixa (a spec 007, RF/Contexto, registrou explicitamente que "próximos vencimentos" 
estava fora de escopo naquele momento). O único indicador relacionado a poupança hoje é
`taxa_poupanca_percentual` (`lib/queries/projecao.ts`), um retrospecto de leitura, não
uma meta.

Esta spec depende da Spec 009 (`009-dividas-compras.md`) para o cálculo de
"comprometido", que soma parcelas de dívidas às despesas fixas — ver Dependências.

## Escopo

**Dentro do escopo**
- Configuração de uma meta de reserva percentual (nova, com valor padrão de 20%).
- Cálculo mensal de "comprometido" (despesas fixas + parcelas de dívidas ativas) e
  "livre" (receita líquida − comprometido), ao longo do horizonte do dashboard.
- Projeção de reserva acumulada nos horizontes de 3, 6 e 12 meses a partir de hoje,
  assumindo que a meta percentual é guardada todo mês sobre o valor "livre".
- Comparação entre a reserva projetada e a reserva real acumulada (soma dos saldos
  mensais de transações confirmadas desde o primeiro mês com dado no sistema).
- Número de destaque com o valor projetado de reserva ao final do horizonte de 12
  meses e o mês correspondente.
- Fluxo de caixa futuro (30/60/90 dias): saldo projetado dia a dia, com destaque
  visual para dias em que o saldo projetado fica negativo.
- Materialização automática da projeção ao abrir o dashboard, caso o horizonte
  materializado seja menor que 90 dias.

**Fora do escopo**
- Alterar a lógica de materialização mensal existente (spec 005) — esta spec só
  garante um horizonte mínimo materializado, sem mudar como/quando as `transactions`
  são geradas a partir de `recurring_rules`/`income_sources`.
- Despesas variáveis não entram no cálculo de "comprometido" (são estimativa, não
  compromisso certo).
- Metas de reserva nomeadas/por objetivo (ex.: "reserva de emergência" vs. "viagem") —
  só uma meta percentual única por usuário.
- Notificações/alertas quando o saldo diário fica negativo — só destaque visual na
  tela, sem push (PRD → fora de escopo: notificações push).
- Qualquer alteração nos gráficos e indicadores já entregues pelas specs 005-008 —
  esta spec só adiciona seções novas.

## Histórias de usuário

- **HU01** — Como usuário, quero configurar minha meta de reserva mensal
  (percentual), para que a projeção reflita quanto realmente pretendo guardar.
- **HU02** — Como usuário, quero ver a reserva acumulada projetada em 3/6/12 meses,
  para saber quanto terei guardado se mantiver o ritmo atual.
- **HU03** — Como usuário, quero comparar a reserva projetada com a reserva real
  acumulada até agora, para saber se estou no ritmo ou atrasado.
- **HU04** — Como usuário, quero ver um número de destaque com a projeção em 12
  meses, para entender de forma direta o resultado do meu ritmo atual.
- **HU05** — Como usuário, quero ver meu saldo projetado dia a dia nos próximos
  30/60/90 dias, para saber se ficarei sem saldo antes de receber.
- **HU06** — Como usuário, quero saber quanto da minha renda já está comprometido com
  dívidas e contas fixas, para saber quanto realmente é livre antes de qualquer gasto
  extra.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário autenticado (único usuário da V1) | Configura a meta de reserva e consulta as seções novas do dashboard |

## Requisitos Funcionais (EARS)

- **RF01** (HU01) — O sistema DEVE permitir configurar um percentual-meta de reserva,
  assumindo 20% como valor padrão quando nenhum valor tiver sido configurado ainda.
  _(ubíquo)_
- **RF02** (HU06) — O sistema DEVE calcular, para cada mês do horizonte do dashboard,
  o valor "comprometido" como a soma das despesas de regras recorrentes do tipo fixo
  mais as parcelas de dívidas ativas vencendo naquele mês. _(ubíquo)_
- **RF03** (HU06) — O sistema DEVE calcular, para cada mês do horizonte, o valor
  "livre" como a receita líquida do mês menos o valor comprometido (RF02). _(ubíquo)_
- **RF04** (HU06) — SE o valor comprometido superar a receita líquida de um mês,
  ENTÃO o sistema DEVE exibir o valor livre como negativo daquele mês, sem impedir a
  exibição. _(indesejado)_
- **RF05** (HU02) — O sistema DEVE calcular a reserva acumulada projetada para os
  horizontes de 3, 6 e 12 meses a partir de hoje, somando mês a mês o percentual-meta
  (RF01) aplicado sobre o valor livre (RF03) de cada mês. _(ubíquo)_
- **RF06** (HU03) — O sistema DEVE calcular a reserva real acumulada como a soma dos
  saldos mensais de transações confirmadas (`pago = true`) desde o primeiro mês com
  transação confirmada registrada no sistema. _(ubíquo)_
- **RF07** (HU03) — O sistema DEVE exibir a reserva projetada e a reserva real de
  forma comparável, permitindo identificar se o ritmo real está adiantado, no ritmo
  ou atrasado em relação à projeção. _(ubíquo)_
- **RF08** (HU04) — O sistema DEVE exibir um número de destaque com o valor total
  projetado de reserva ao final do horizonte de 12 meses e o mês correspondente.
  _(ubíquo)_
- **RF09** (HU05) — O sistema DEVE exibir o saldo projetado dia a dia para os
  próximos 30, 60 e 90 dias, a partir da data de cada `transaction` já materializada.
  _(ubíquo)_
- **RF10** (HU05) — QUANDO o usuário abrir o dashboard e o horizonte de
  `transactions` materializadas for menor que 90 dias a partir de hoje, o sistema
  DEVE materializar automaticamente a projeção necessária para cobrir ao menos 90
  dias. _(evento)_
- **RF11** (HU05) — SE o saldo projetado de algum dia do horizonte de 30/60/90 dias
  for negativo, ENTÃO o sistema DEVE destacar visualmente esse dia como alerta, sem
  bloquear a navegação. _(indesejado)_

## Requisitos Não-Funcionais

- **RNF01** — Todas as métricas novas (RF02-RF09, RF11) DEVEM ser calculadas por
  agregação read-only sobre `transactions`/`dividas` já materializadas — nenhuma nova
  lógica de materialização mensal (mantém ADR-001 do PRD); a única exceção é o
  gatilho de materialização automática de RF10, que reaproveita o Route Handler de
  projeção já existente (spec 005), sem lógica de materialização nova.
- **RNF02** — Todo cálculo de percentual/divisão (ex.: percentual comprometido) DEVE
  tratar denominador zero retornando um valor explícito de indisponibilidade
  (`null`), nunca `NaN`/`Infinity` — mesmo padrão RNF02 da spec 007.
- **RNF03** — A configuração de meta de reserva DEVE ser validada via zod
  (percentual entre 0 e 1).
- **RNF04** — A nova tabela de configuração de reserva e as consultas novas DEVEM
  operar sob as mesmas policies de RLS por `user_id` já vigentes — nenhuma policy
  nova é criada.

## Design técnico

- Nova tabela `configuracao_reserva` (uma linha por usuário): `meta_percentual`,
  sem vigência histórica (diferente de `pj_tax_config`) — é um alvo de exibição, não
  precisa da garantia de imutabilidade retroativa que `pj_tax_config` tem.
- `lib/schemas/configuracao-reserva.schema.ts` (zod).
- `lib/actions/configuracao-reserva.ts` + `app/api/configuracao-reserva/route.ts`
  (`GET`/`PATCH`, upsert simples — sempre uma linha por usuário).
- `lib/queries/projecao.ts` estendido com três funções novas, todas derivadas dos
  dados já lidos (mesmo espírito do ADR-003 da spec 007):
  - `calcularComprometidoLivre` (RF02-RF04) — consumida também pela simulação de
    Compras (Spec 009).
  - `calcularReservaProjetada` (RF05-RF08) — combina `configuracao_reserva`, os
    valores "livre" mensais e a soma histórica de saldos confirmados.
  - `calcularFluxoCaixaDiario` (RF09, RF11) — agrega `transactions` por `data` (não
    por `mes_referencia`) dentro da janela de 30/60/90 dias.
- Novo endpoint `GET /api/dashboard/fluxo-caixa` — em vez de estender
  `GET /api/projecao` (ver ADR-006), incluindo o gatilho de materialização
  automática (RF10) quando o horizonte materializado for insuficiente.
- `hooks/use-fluxo-caixa.ts` (TanStack Query) consumindo o endpoint novo.
- Componentes novos em `components/dashboard/`: `reserva-projetada-chart.tsx`,
  `reserva-destaque-card.tsx`, `fluxo-caixa-diario-chart.tsx`,
  `comprometido-livre-card.tsx` (padrão Recharts, ADR-032 do PRD).
- Controle de edição da meta de reserva embutido no próprio
  `reserva-projetada-chart.tsx`/card relacionado (input inline), sem tela de
  configurações geral dedicada (ver ADR-005).
- `app/(dashboard)/page.tsx` atualizado incluindo os blocos novos, mantendo os já
  existentes (specs 005-008) intactos.

### Contratos (API / dados)

**Modelo de dados** — nova tabela:

```sql
create table configuracao_reserva (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) unique,
  meta_percentual numeric not null default 0.20,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

**`GET /api/configuracao-reserva`** → `{ "meta_percentual": 0.20 }`

**`PATCH /api/configuracao-reserva`** — `{ "meta_percentual": 0.25 }` (upsert; cria a
linha na primeira chamada).

**`GET /api/dashboard/fluxo-caixa?dias=90`**:

```json
{
  "comprometido_livre_por_mes": [
    {
      "mes_referencia": "2026-08",
      "comprometido": 2000.00,
      "livre": 3100.00,
      "percentual_comprometido": 0.39
    }
  ],
  "reserva": {
    "meta_percentual": 0.20,
    "projetada": [
      { "horizonte_meses": 3, "valor": 1860.00 },
      { "horizonte_meses": 6, "valor": 3900.00 },
      { "horizonte_meses": 12, "valor": 8200.00, "mes_final": "2027-07" }
    ],
    "real_acumulada": 4200.00
  },
  "fluxo_diario": [
    { "data": "2026-07-10", "saldo_projetado": 3800.00, "negativo": false }
  ]
}
```

`percentual_comprometido` e `livre` seguem RNF02 (`null` quando a receita líquida do
mês for zero).

### Integrações externas

Nenhuma — mesma superfície das specs 005-008 (Supabase Postgres + Auth + RLS).

## Dependências

- Spec 009 (`009-dividas-compras.md`) — fornece a tabela `dividas` consumida por
  `calcularComprometidoLivre` (RF02). Ordem de implementação recomendada: (1) modelo
  de dados de dívidas da Spec 009, (2) as seções desta spec, (3) simulação de Compras
  da Spec 009 (que consome `calcularComprometidoLivre` desta spec).
- Spec 005 (`005-transacoes-projecao-dashboard.md`) — base de materialização
  (`materializar-projecao.ts`) reaproveitada pelo gatilho automático de RF10.
- Spec 007/008 — layout atual do dashboard e componentes de gráfico (Recharts, ADR-032
  do PRD) onde os blocos novos são inseridos.
- `.agents/skills/projecao-financeira/` — regras de agregação sobre `transactions`.
- `.agents/skills/database/` — nova tabela `configuracao_reserva`.

## Decisões técnicas (ADRs)

### ADR-001 — Nova tabela `configuracao_reserva`, sem vigência histórica (atende: RF01)
- **Contexto:** era preciso decidir onde guardar a meta de reserva percentual
  configurável, e se ela precisa do mesmo mecanismo de vigência de `pj_tax_config`.
- **Decisão:** tabela própria com uma linha por usuário, sem `vigencia_inicio`/
  `vigencia_fim` — mudar a meta não precisa preservar o valor histórico usado em
  meses passados, diferente de `pj_tax_config` (PRD RF05).
- **Motivo:** a meta de reserva é um alvo de exibição prospectivo, não um dado que
  afeta o cálculo de `valor_liquido` de transações já materializadas; não existe
  hoje uma tabela de configurações gerais no produto para reaproveitar.
- **Consequências:** se o usuário mudar a meta, gráficos de reserva projetada
  recalculam com o novo percentual mesmo para meses já "projetados" anteriormente —
  comportamento aceito, já que é sempre uma projeção prospectiva, não um registro
  histórico.

### ADR-002 — "Comprometido" restrito a despesas fixas + dívidas, sem variáveis (atende: RF02)
- **Contexto:** era preciso decidir se despesas variáveis (estimadas pela média
  histórica) contam como "comprometido".
- **Decisão:** só despesas de `recurring_rules` tipo fixo e parcelas de `dividas`
  ativas contam como comprometido; despesas variáveis ficam de fora.
- **Motivo:** decisão explícita do usuário — despesas variáveis são estimativa, não
  um compromisso certo do mês.
- **Consequências:** o valor "livre" exibido pode ser mais otimista do que a
  realidade em meses com despesas variáveis altas — comportamento aceito, coerente
  com a definição de "comprometido" escolhida.

### ADR-003 — Fluxo de caixa diário deriva de `transactions.data` já existente (atende: RF09)
- **Contexto:** era preciso decidir se a granularidade diária do fluxo de caixa
  exige uma nova materialização própria, separada da materialização mensal.
- **Decisão:** o fluxo de caixa diário é só uma agregação diferente (por `data`, não
  por `mes_referencia`) sobre as mesmas `transactions` já materializadas pela
  spec 005 — nenhuma coluna ou lógica de materialização nova.
- **Motivo:** `transactions.data` já guarda o dia exato desde a spec 005; criar uma
  materialização diária separada duplicaria lógica já existente.
- **Consequências:** o fluxo de caixa diário só é preciso na medida em que o
  horizonte mensal correspondente já foi materializado — ver RF10/ADR-004.

### ADR-004 — Materialização automática ao abrir o dashboard quando o horizonte for menor que 90 dias (atende: RF10)
- **Contexto:** o fluxo de caixa futuro (RF09) depende de `transactions` já
  materializadas; sem isso, o gráfico de 90 dias ficaria incompleto sempre que o
  usuário não rodasse a projeção manualmente com frequência.
- **Decisão:** `GET /api/dashboard/fluxo-caixa` verifica se o horizonte materializado
  cobre ao menos 90 dias a partir de hoje e, se não cobrir, chama a materialização
  (RF02 do PRD) automaticamente antes de responder.
- **Motivo:** decisão explícita do usuário — evita que o usuário precise lembrar de
  rodar a projeção manualmente só para ver o fluxo de caixa completo.
- **Consequências:** abrir o dashboard pode disparar uma escrita (materialização);
  aceitável porque reaproveita a mesma regra de deduplicação já garantida pelo RF02
  do PRD, sem risco de `transactions` duplicadas.

### ADR-005 — Meta de reserva editável inline no card do dashboard, sem tela de configurações dedicada (atende: RF01)
- **Contexto:** não existe hoje uma tela de "Configurações" geral no produto; era
  preciso decidir onde o usuário edita a meta percentual.
- **Decisão:** o percentual é editado diretamente no componente do dashboard que
  exibe a Projeção de Reserva (input inline), sem criar uma tela de configurações
  nova só para este campo.
- **Motivo:** criar uma tela inteira de configurações para um único campo seria
  complexidade não justificada (gate de simplicidade) — se mais configurações gerais
  surgirem no futuro, uma tela dedicada pode ser criada revisitando esta decisão.
- **Consequências:** se outras preferências de usuário surgirem depois, esta decisão
  precisa ser revisitada (provável tela de configurações centralizada).

### ADR-006 — Novo endpoint `GET /api/dashboard/fluxo-caixa`, em vez de estender `/api/projecao` (atende: RF02-RF11)
- **Contexto:** `GET /api/projecao` (spec 005, estendido pela spec 007) já retorna um
  payload rico consumido pelos gráficos existentes; era preciso decidir se as
  métricas novas desta spec entram na mesma resposta ou num endpoint próprio.
- **Decisão:** endpoint novo e dedicado, `GET /api/dashboard/fluxo-caixa`, para as
  métricas desta spec.
- **Motivo:** mantém o contrato de `/api/projecao` estável para os componentes já
  existentes (specs 005-008), e evita uma resposta única gigante misturando
  propósitos diferentes (variação de gastos vs. planejamento prospectivo).
- **Consequências:** o dashboard passa a fazer duas chamadas de leitura em vez de
  uma; aceitável dado o volume baixo de dados e uso pessoal (PRD RNF01).

## Riscos e trade-offs

- **Risco:** "reserva real acumulada desde o primeiro mês com transação confirmada"
  pode ser um valor baixo/enganoso se o usuário começou a usar o app recentemente. →
  Mitigação: nenhuma automática — decisão explícita do usuário na rodada de
  clarificação.
- **Risco:** enquanto a Spec 009 (dívidas) não estiver implementada, "comprometido"
  considera só despesas fixas (soma de dívidas = zero). → Mitigação: nenhuma
  automática; seguir a ordem de implementação recomendada nas Dependências evita esse
  estado intermediário.
- **Risco:** materialização automática ao abrir o dashboard (RF10) pode surpreender
  o usuário com uma escrita implícita. → Mitigação: reaproveita a mesma regra de
  deduplicação já existente (RF02 do PRD) — sem risco de duplicidade, só de latência
  adicional na primeira carga do dia.
- **Risco (já sinalizado no PRD, reforçado aqui):** sem testes automatizados, todo
  cálculo de percentual/divisão é a parte mais arriscada de quebrar silenciosamente.
  → Mitigação: RF04/RNF02 exigem tratamento explícito de indisponibilidade; revisar
  cada fórmula com atenção redobrada (skill `projecao-financeira`).

## Critérios de aceitação

- [ ] (RF01) O sistema DEVE permitir configurar a meta de reserva, com padrão de 20%
  quando não configurada.
- [ ] (RF02) O sistema DEVE calcular o valor comprometido de cada mês (fixas +
  parcelas de dívidas).
- [ ] (RF03) O sistema DEVE calcular o valor livre de cada mês (receita líquida −
  comprometido).
- [ ] (RF04) SE o comprometido superar a receita líquida, ENTÃO o livre DEVE ser
  exibido negativo, sem erro.
- [ ] (RF05) O sistema DEVE calcular a reserva projetada nos horizontes de 3/6/12
  meses.
- [ ] (RF06) O sistema DEVE calcular a reserva real acumulada desde o primeiro mês
  com transação confirmada.
- [ ] (RF07) O sistema DEVE exibir reserva projetada e real de forma comparável.
- [ ] (RF08) O sistema DEVE exibir o número de destaque da reserva projetada em 12
  meses com o mês correspondente.
- [ ] (RF09) O sistema DEVE exibir o saldo projetado dia a dia para 30/60/90 dias.
- [ ] (RF10) QUANDO o horizonte materializado for menor que 90 dias, o sistema DEVE
  materializar automaticamente ao abrir o dashboard.
- [ ] (RF11) SE algum dia do horizonte tiver saldo negativo, ENTÃO ele DEVE ser
  destacado visualmente.

## Plano de implementação

1. Criar a tabela `configuracao_reserva` no Supabase (manual, mesmo padrão das specs
   anteriores).
2. `lib/schemas/configuracao-reserva.schema.ts` + `lib/actions/configuracao-reserva.ts`
   + `app/api/configuracao-reserva/route.ts`.
3. Estender `lib/queries/projecao.ts`: `calcularComprometidoLivre`,
   `calcularReservaProjetada`, `calcularFluxoCaixaDiario`.
4. `app/api/dashboard/fluxo-caixa/route.ts` (`GET`), incluindo o gatilho de
   materialização automática (RF10, ADR-004).
5. `hooks/use-fluxo-caixa.ts` (TanStack Query).
6. Componentes novos: `reserva-projetada-chart.tsx`, `reserva-destaque-card.tsx`,
   `fluxo-caixa-diario-chart.tsx`, `comprometido-livre-card.tsx`.
7. Atualizar `app/(dashboard)/page.tsx` incluindo os blocos novos, mantendo os já
   existentes intactos.
8. Verificação manual (sem testes automatizados, PRD → Restrições): mudar a meta
   percentual reflete na projeção; comprometido soma fixas + dívidas corretamente;
   fluxo diário destaca dias negativos; materialização automática não duplica
   `transactions`; nenhum cálculo quebra com receita líquida zero.

## Skills relacionadas

- `.agents/skills/projecao-financeira/` — regra central: toda métrica nova deriva de
  dados já materializados, sem recalcular a lógica de projeção existente.
- `.agents/skills/database/` — nova tabela `configuracao_reserva`, RLS por `user_id`.
- `.agents/skills/arquitetura/` — novo Route Handler dedicado (ADR-006), extensão de
  query existente.
- `.agents/skills/seguranca/` — validação zod do percentual de meta; RLS herdada.
- `.agents/skills/tecnologias/tanstack/` — `hooks/use-fluxo-caixa.ts`.
- `.agents/skills/tecnologias/forms/` — input inline de edição da meta (react-hook-form
  + zod).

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
