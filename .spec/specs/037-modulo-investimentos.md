# Spec 037 — Módulo Investimentos: guardado, reserva mínima, meta e verba mensal

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia.

| Campo | Valor |
|-------|-------|
| ID | 037 |
| Slug | `modulo-investimentos` |
| Status | Concluída |
| Criada em | 2026-10-14 |
| Atualizada em | 2026-10-15 |
| Responsável | Usuário (dono do produto) |

Origem: GitHub Project "Guardadinho" — issue #4 (Módulo "Investimentos").

## Objetivo

Dar ao usuário uma página que responde: quanto já tenho guardado, quanto preciso ter
de reserva mínima (6 meses de despesas essenciais), quanto falta para a minha meta, e
— com uma verba mensal de gastos definida (ex.: R$ 1.200 do dia 10 ao dia 10) —
quanto posso gastar por dia e quanto sobra para guardar em cada ciclo. Complementa o
objetivo do PRD de planejar o futuro, agora olhando para o que é acumulado.

## Contexto

- **Reserva/meta:** a tabela `configuracao_reserva` (1 linha por usuário,
  `meta_percentual`, PRD `.spec/prd.md:182-188`, ADR-042) não tem mais nenhum código
  que a use — a spec 033 (ADR-004) removeu API/hook/cards e manteve a tabela para
  este módulo.
- **Dia a Dia (spec 031, Concluída, flag `dia_a_dia` desligada):**
  `src/app/(dashboard)/dia-a-dia/page.tsx` (`CicloCard`),
  `GET /api/dashboard/dia-a-dia`, `use-dia-a-dia.ts`,
  `calcularGastoDiario()` em `src/lib/queries/dia-a-dia.ts:67-147`. Calcula ciclos
  entre datas de salário (`income_sources.dia_recebimento`), disponível = receita −
  todas as despesas do ciclo e valor por dia; o controle "guardar" não é persistido.
  Esta spec o substitui.
- **Essencial:** não existe nenhuma marcação de essencial em `recurring_rules`,
  `dividas` ou `categories`.
- **Subtipos (spec 032):** despesa = `casa, divida, saude, alimentacao, transporte,
  lazer, assinaturas, educacao, impostos, outros`; receita = `pagamento, extra,
  rendimentos, outros` (`categoria.schema.ts:9-23`, CHECK `categories_subtipo_check`).
- **Despesa avulsa:** a spec 036 cria `POST /api/transacoes/avulsas` (com `pago`
  opcional) e `transactions.descricao`; esta spec usa esse recurso para aportes
  avulsos.
- "Pago" = `transactions.pago = true` (critério da spec 033).

## Escopo

**Dentro do escopo**
- Página `/investimentos` no menu principal (desktop) e em "Mais" (mobile).
- Novo subtipo de despesa `investimento`; despesas pagas com ele são aportes.
- Guardado = saldo inicial + aportes pagos − resgates.
- Registro de aporte avulso (despesa avulsa já paga) e de resgate (sem transação).
- Marcação `essencial` em contas recorrentes e dívidas; reserva mínima = soma das
  despesas essenciais previstas nos 6 meses seguintes ao atual.
- Meta livre em R$ e percentuais atingidos (reserva e meta).
- Verba mensal configurável (valor + dia de início do ciclo), valor por dia e sobra
  para guardar em 12 ciclos.
- Configuração persistida em `configuracao_reserva` (novas colunas).
- Remoção do Dia a Dia (página, API, hook, cálculo, flag).

**Fora do escopo**
- Acompanhar gasto real contra a verba (a verba é só informativa).
- Rentabilidade, tipos de investimento, corretoras, cotações ou integração externa.
- Múltiplas metas ou carteiras.
- Resgate como transação/receita (é só um ajuste do guardado).
- Persistir valores do antigo controle "guardar" do Dia a Dia.
- Excluir aportes da sobra do dashboard (spec 033): aportes são despesas e reduzem a
  sobra lá, por decisão do usuário.
- Remover a coluna `configuracao_reserva.meta_percentual` (fica sem uso).
- Marcação de essencial em categorias ou em despesas avulsas.

## Histórias de usuário

- **HU01** — Como usuário, quero ver quanto já tenho guardado, para saber meu
  patrimônio guardado sem fazer contas.
- **HU02** — Como usuário, quero registrar aportes (avulsos ou recorrentes) e
  resgates, para que o guardado reflita o que entrou e saiu.
- **HU03** — Como usuário, quero marcar contas recorrentes e dívidas como essenciais e
  ver a reserva mínima de 6 meses e quanto dela já atingi, para saber se estou
  protegido.
- **HU04** — Como usuário, quero definir uma meta em R$ e ver o percentual atingido,
  para acompanhar meu objetivo.
- **HU05** — Como usuário, quero definir uma verba mensal de gastos com dia de início
  e ver quanto posso gastar por dia e quanto sobra para guardar em cada ciclo, para
  planejar quanto investir.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário autenticado | Configura, registra aportes/resgates, marca essenciais, visualiza |

## Requisitos Funcionais (EARS)

Definições:
- **Categoria Investimento** = categoria `tipo = despesa`, `subtipo = investimento`.
- **Aporte** = transação `tipo = despesa`, `pago = true`, com Categoria Investimento
  (qualquer origem: avulsa, regra recorrente ou lançada em Transações).
- **Guardado** = `saldo_inicial` + Σ valor dos Aportes − Σ valor dos resgates.
- **Despesa essencial** = transação de despesa vinculada a regra com
  `essencial = true` ou a dívida com `essencial = true`.
- **Reserva mínima** = Σ valor das despesas essenciais (pagas ou não) com
  `mes_referencia` nos 6 meses seguintes ao mês atual (ex.: em out/2026,
  nov/2026–abr/2027).
- **Ciclo** = de `dia_inicio_ciclo` de um mês (inclusive) até a véspera do mesmo dia
  no mês seguinte; dias inexistentes (29–31) usam o último dia do mês.
- **Receita do ciclo** = Σ das receitas com `data` dentro do ciclo, pagas ou não, com
  a mesma definição de valor de receita do dashboard (spec 033/034).
- **Contas do ciclo** = Σ das despesas com `data` dentro do ciclo, pagas ou não,
  vinculadas a regra recorrente ou dívida, **exceto** Categoria Investimento.
- **Sobra para guardar** = Receita do ciclo − Contas do ciclo − verba mensal.

Subtipo e essencial:
- **RF01** (HU02) — O sistema DEVE aceitar `investimento` como subtipo de categoria de
  despesa (rótulo "Investimento"), no formulário de categorias e na validação do
  banco. _(ubíquo)_
- **RF02** (HU03) — O sistema DEVE permitir marcar e desmarcar "Essencial" no
  formulário de conta recorrente e no de dívida, e exibir a marcação nas listas de
  Contas Recorrentes e Dívidas. Itens existentes começam não essenciais. _(ubíquo)_

Página e guardado:
- **RF03** (HU01) — O sistema DEVE exibir o item "Investimentos" no menu principal do
  desktop (após Casa) e em "Mais" no mobile, levando a `/investimentos`. _(ubíquo)_
- **RF04** (HU01) — O sistema DEVE exibir o Guardado e sua composição (saldo inicial,
  total de aportes, total de resgates). _(ubíquo)_
- **RF05** (HU02) — O sistema DEVE listar os aportes e resgates dos últimos 12 meses
  em ordem cronológica decrescente, com data, descrição/categoria, valor e tipo
  (aporte/resgate). _(ubíquo)_
- **RF06** (HU02) — QUANDO o usuário registrar um aporte avulso (Categoria
  Investimento, data, valor, descrição opcional), o sistema DEVE criar uma despesa
  avulsa já paga (spec 036), que aparece em Transações e soma no Guardado. _(evento)_
- **RF07** (HU02) — ONDE existir conta recorrente com Categoria Investimento, o
  sistema DEVE somar ao Guardado apenas as transações dela marcadas como pagas.
  _(opcional)_
- **RF08** (HU02) — QUANDO o usuário registrar um resgate (data, valor > 0,
  descrição opcional), o sistema DEVE reduzir o Guardado sem criar transação.
  _(evento)_
- **RF09** (HU02) — SE o valor do resgate for maior que o Guardado atual, ENTÃO o
  sistema DEVE rejeitar com mensagem em português. _(indesejado)_
- **RF10** (HU02) — QUANDO o usuário excluir um resgate, o sistema DEVE restaurar o
  Guardado correspondente. _(evento)_
- **RF11** (HU02) — ENQUANTO o usuário não tiver nenhuma Categoria Investimento, o
  sistema DEVE desabilitar "Registrar aporte" e orientar a criar uma em Categorias.
  _(estado)_

Reserva e meta:
- **RF12** (HU03) — O sistema DEVE exibir a Reserva mínima, o percentual atingido
  (Guardado ÷ Reserva mínima, limitado a exibir "100%+" acima de 100%) e quanto
  falta (zero se atingida), com a lista das contas/dívidas essenciais e o valor de
  cada uma no período. _(ubíquo)_
- **RF13** (HU03) — ENQUANTO não houver itens essenciais, o sistema DEVE exibir a
  reserva como "não definida", orientando a marcar contas e dívidas essenciais.
  _(estado)_
- **RF14** (HU03) — SE algum dos 6 meses da reserva não tiver transações
  materializadas, ENTÃO o sistema DEVE informar quantos meses estão sem projeção,
  indicando que a reserva pode estar subestimada. _(indesejado)_
- **RF15** (HU04) — ONDE houver meta em R$ configurada, o sistema DEVE exibir a meta,
  o percentual atingido (Guardado ÷ meta) e quanto falta; sem meta, exibir convite
  para defini-la. _(opcional)_

Verba mensal:
- **RF16** (HU05) — QUANDO o usuário salvar a configuração (saldo inicial ≥ 0, meta ≥
  0 ou vazia, verba ≥ 0 ou vazia, dia de início 1–31), o sistema DEVE persisti-la e
  recalcular a página. _(evento)_
- **RF17** (HU05) — ONDE a verba estiver configurada, o sistema DEVE exibir o ciclo
  atual e os 11 seguintes, cada um com: período (início–fim), Receita do ciclo,
  Contas do ciclo, verba, valor por dia (verba ÷ dias do ciclo; no ciclo atual,
  verba ÷ dias restantes incluindo hoje) e Sobra para guardar. _(opcional)_
- **RF18** (HU05) — O sistema DEVE exibir o total de Sobra para guardar dos 12 ciclos.
  _(ubíquo)_
- **RF19** (HU05) — SE a Sobra para guardar de um ciclo for negativa, ENTÃO o sistema
  DEVE destacá-la como déficit e somá-la negativa no total. _(indesejado)_
- **RF20** (HU05) — ENQUANTO a verba não estiver configurada, o sistema DEVE exibir
  convite para configurá-la no lugar dos ciclos. _(estado)_

Geral:
- **RF21** — SE a requisição de dados de Investimentos falhar, ENTÃO o sistema DEVE
  exibir mensagem de erro em português com ação "Tentar novamente". _(indesejado)_
- **RF22** — O sistema NÃO DEVE mais ter a página Dia a Dia, seu endpoint nem a flag
  `NEXT_PUBLIC_FEATURE_DIA_A_DIA`; `/dia-a-dia` responde 404. _(ubíquo)_

## Requisitos Não-Funcionais

- **RNF01** — Herda as restrições do PRD (→ Restrições): free tier, timezone
  `America/Sao_Paulo` para "hoje" e mês atual, sem testes automatizados.
- **RNF02** — A página DEVE carregar com no máximo 1 requisição de leitura
  (endpoint consolidado).
- **RNF03** — Todos os cálculos (guardado, reserva, ciclos) DEVEM ocorrer no
  servidor, nunca com o relógio do cliente.
- **RNF04** — RLS por `user_id` em `configuracao_reserva`, na tabela nova de resgates
  e nas leituras; client Supabase server-side da sessão (skill `seguranca`).
- **RNF05** — Valores monetários com 2 casas decimais; `descricao` de resgate até
  120 caracteres (mesmo limite da spec 036).
- **RNF06** — Layout responsivo no padrão da spec 035.

## Design técnico

- **Leitura:** `GET /api/investimentos` (Route Handler → `src/lib/queries/investimentos.ts`).
  Lê configuração, categorias de subtipo `investimento`, aportes, resgates,
  transações essenciais dos 6 meses seguintes e transações dos 12 ciclos
  (recorte por `data`); agrega em memória. O cálculo de ciclos parte de
  `calcularGastoDiario()` (spec 031), trocando a origem do ciclo para
  `dia_inicio_ciclo` e as regras de Contas/verba desta spec.
- **Configuração:** `PATCH /api/investimentos/configuracao` faz upsert da linha do
  usuário em `configuracao_reserva`.
- **Resgates:** `POST /api/investimentos/resgates` e
  `DELETE /api/investimentos/resgates/[id]`.
- **Aporte avulso:** UI de Investimentos chama `POST /api/transacoes/avulsas`
  (spec 036) com `pago = true` e Categoria Investimento.
- **Essencial:** campo `essencial` nos schemas zod/forms de regra e dívida e nos
  respectivos `POST`/`PATCH`.
- **Subtipo:** adicionar `investimento` em `categoria.schema.ts` (lista + rótulo) e
  na CHECK.
- **Página:** `src/app/(dashboard)/investimentos/page.tsx`, componentes em
  `src/components/investimentos/`, hook `use-investimentos.ts`; mutations invalidam
  `investimentos`, `transacoes`, `regras`, `dividas`.
- **Menu:** `INVESTIMENTOS` em `NAV_PRINCIPAL` (após Casa) e em `NAV_MAIS`.
- **Remover Dia a Dia:** página, `CicloCard`, rota `/api/dashboard/dia-a-dia`,
  `use-dia-a-dia.ts`, `src/lib/queries/dia-a-dia.ts` (depois de migrar a lógica
  aproveitada), entrada `dia_a_dia` em `features.ts`, `ITENS_FEATURE` e `proxy.ts`,
  e a variável no `.env.example`.

### Contratos (API / dados)

Migração (aplicar manualmente no Supabase):

```sql
alter table categories drop constraint categories_subtipo_check;
alter table categories add constraint categories_subtipo_check check (
  (tipo = 'despesa' and subtipo in ('casa','divida','saude','alimentacao','transporte',
    'lazer','assinaturas','educacao','impostos','investimento','outros'))
  or (tipo = 'receita' and subtipo in ('pagamento','extra','rendimentos','outros'))
);

alter table recurring_rules add column essencial boolean not null default false;
alter table dividas add column essencial boolean not null default false;

alter table configuracao_reserva
  add column saldo_inicial numeric(12,2) not null default 0 check (saldo_inicial >= 0),
  add column meta_valor numeric(12,2) null check (meta_valor >= 0),
  add column verba_mensal numeric(12,2) null check (verba_mensal >= 0),
  add column dia_inicio_ciclo smallint not null default 1
    check (dia_inicio_ciclo between 1 and 31);

create table resgates_investimento (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  data date not null,
  valor numeric(12,2) not null check (valor > 0),
  descricao text null check (descricao is null or char_length(descricao) <= 120),
  created_at timestamptz not null default now()
);
alter table resgates_investimento enable row level security;
-- policies select/insert/delete com user_id = auth.uid() (skill seguranca)
```

> Antes de rodar, conferir no painel do Supabase a definição atual de
> `categories_subtipo_check` e as colunas existentes de `configuracao_reserva`
> (sem migrations versionadas).

`GET /api/investimentos` → `200`:

```json
{
  "guardado": { "total": 15400.0, "saldo_inicial": 10000.0, "aportes": 6400.0,
                "resgates": 1000.0 },
  "movimentacoes": [
    { "id": "uuid", "tipo": "aporte", "data": "2026-10-10", "descricao": "Tesouro",
      "valor": 500.0 },
    { "id": "uuid", "tipo": "resgate", "data": "2026-08-02", "descricao": null,
      "valor": 1000.0 }
  ],
  "reserva": {
    "valor": 21600.0, "percentual": 0.713, "falta": 6200.0,
    "meses_sem_projecao": 0,
    "itens": [{ "origem": "regra", "id": "uuid", "nome": "Aluguel", "valor": 12000.0 }]
  },
  "meta": { "valor": 50000.0, "percentual": 0.308, "falta": 34600.0 },
  "configuracao": { "saldo_inicial": 10000.0, "meta_valor": 50000.0,
                    "verba_mensal": 1200.0, "dia_inicio_ciclo": 10 },
  "ciclos": [
    { "inicio": "2026-10-10", "fim": "2026-11-09", "dias": 31, "dias_restantes": 27,
      "receita": 9000.0, "contas": 5100.0, "verba": 1200.0, "por_dia": 44.44,
      "sobra_para_guardar": 2700.0 }
  ],
  "total_sobra_12_ciclos": 31800.0
}
```

- `reserva` = `null` sem itens essenciais; `meta` = `null` sem meta; `ciclos` = `[]`
  sem verba.
- `por_dia` do ciclo atual usa `dias_restantes`; dos demais, `dias`.

`PATCH /api/investimentos/configuracao`:
`{ "saldo_inicial": 10000, "meta_valor": 50000, "verba_mensal": 1200, "dia_inicio_ciclo": 10 }`
→ `200`; `400` "Dados inválidos".

`POST /api/investimentos/resgates`: `{ "data": "2026-10-14", "valor": 500, "descricao": null }`
→ `201`; `422` "Resgate maior que o valor guardado". `DELETE /api/investimentos/resgates/[id]` → `200` / `404`.

### Integrações externas

Nenhuma.

## Dependências

- **Spec 032** (subtipos de categoria) — Concluída.
- **Spec 033** (dashboard; `configuracao_reserva` preservada) — Concluída.
- **Spec 036** (despesa avulsa e `transactions.descricao`) — implementar antes.
- **Spec 031** (Dia a Dia) — substituída e removida aqui.
- **Spec 010** / ADR-042 do PRD (`configuracao_reserva`) — revisitadas.
- **Spec 034** (definição de receita sem bruto/líquido).

## Decisões técnicas (ADRs)

### ADR-001 — Aporte é despesa paga de subtipo `investimento` (atende: RF01, RF06, RF07)
- **Contexto:** o guardado precisa de uma origem; o usuário quer que o aporte saia do
  caixa como despesa.
- **Decisão:** novo subtipo de despesa `investimento`; toda despesa paga com ele é
  aporte, venha de avulsa, regra recorrente ou Transações.
- **Motivo:** uma única fonte de verdade e aportes recorrentes de graça via Contas
  Recorrentes. Descartados: tabela própria de aportes sem transação (não apareceria
  no fluxo de caixa); marcação só para aportes feitos pela tela (aportes lançados
  em Transações não contariam).
- **Consequências:** aportes reduzem a sobra do dashboard (spec 033) — aceito pelo
  usuário.

### ADR-002 — Resgate é ajuste sem transação, em tabela própria (atende: RF08–RF10)
- **Contexto:** resgates precisam reduzir o guardado.
- **Decisão:** tabela `resgates_investimento`; não cria receita.
- **Motivo:** escolha do usuário; não infla receitas nem a sobra. Descartado:
  receita de subtipo "resgate".
- **Consequências:** dinheiro resgatado não aparece como entrada no dashboard.

### ADR-003 — Saldo inicial como valor de configuração (atende: RF04, RF16)
- **Contexto:** o usuário já tem dinheiro guardado antes de usar o app.
- **Decisão:** coluna `saldo_inicial` em `configuracao_reserva`, sem transação.
- **Motivo:** não distorcer o histórico de despesas com um aporte retroativo.
  Descartado: lançar como aporte com data antiga.

### ADR-004 — Essencial marcado em regra e dívida (atende: RF02, RF12)
- **Contexto:** a reserva de 6 meses depende de quais gastos são essenciais.
- **Decisão:** coluna `essencial` (padrão `false`) em `recurring_rules` e `dividas`.
- **Motivo:** escolha do usuário; granularidade por conta. Descartados: na categoria
  (menos preciso); só em regras (deixaria dívidas de fora).
- **Consequências:** despesas avulsas nunca entram na reserva.

### ADR-005 — Reserva = soma real dos 6 meses seguintes (atende: RF12, RF14)
- **Contexto:** "6 meses de despesas essenciais" admite média ou soma.
- **Decisão:** Σ das despesas essenciais previstas nos 6 meses seguintes ao atual.
- **Motivo:** escolha do usuário; reflete dívidas que terminam no período.
  Descartados: média da projeção de 12 meses × 6; média histórica paga.
- **Consequências:** depende de projeção materializada — RF14 avisa meses sem
  projeção.

### ADR-006 — Verba informativa; sobra exclui avulsas e aportes (atende: RF17–RF19)
- **Contexto:** a verba representa os gastos do dia a dia; aportes são o que se
  guarda.
- **Decisão:** Sobra = receita do ciclo − (regras + dívidas, exceto Investimento) −
  verba; sem acompanhar gasto real.
- **Motivo:** escolha do usuário; evita contar avulsas duas vezes (já cobertas pela
  verba) e descontar da sobra o próprio aporte. Descartados: verba − gasto real;
  incluir todas as despesas.
- **Consequências:** gastos avulsos acima da verba não aparecem nesta página.

### ADR-007 — Ciclo por dia configurável, substituindo o Dia a Dia (atende: RF16, RF17, RF22)
- **Contexto:** o Dia a Dia usa o dia do salário e não persiste nada; o usuário quer
  "do dia 10 ao dia 10".
- **Decisão:** `verba_mensal` e `dia_inicio_ciclo` em `configuracao_reserva`; Dia a
  Dia removido.
- **Motivo:** escolha do usuário; uma página só para planejar quanto guardar e reuso
  da tabela já reservada pela spec 033. Descartados: manter o Dia a Dia atrás da
  flag; tabela nova de configuração.
- **Consequências:** `meta_percentual` fica sem uso; reverte a spec 031 e as ADRs do
  PRD relacionadas — registrar via `sdd-exec`.

## Riscos e trade-offs

- CHECK de subtipo pode divergir do que está no banco → conferir no painel antes da
  migração (mesmo alerta da spec 032).
- Reserva subestimada sem projeção materializada → RF14 informa meses sem projeção.
- Ciclos cruzam meses e usam `data` (não `mes_referencia`) → transações com `data`
  divergente do mês de referência caem no ciclo pela data real; esperado.
- Remover Dia a Dia apaga código usado só por ele → buscar consumidores antes;
  lint/typecheck pegam imports quebrados.

## Critérios de aceitação

- [ ] (RF01) Criar a categoria "Tesouro" com subtipo Investimento funciona; o banco
  aceita o subtipo.
- [ ] (RF02) "Aluguel" (regra) e "Sofá" (dívida) podem ser marcados como essenciais
  e a marcação aparece nas listas; itens antigos estão desmarcados.
- [ ] (RF03) "Investimentos" aparece no menu após Casa e em "Mais" no mobile.
- [ ] (RF04, RF06) Com saldo inicial R$ 10.000, registrar aporte avulso de R$ 500 em
  "Tesouro" mostra Guardado R$ 10.500 e a despesa aparece paga em Transações.
- [ ] (RF07) Uma regra "Aporte mensal" de R$ 300 em "Tesouro" só soma ao Guardado
  depois que a transação do mês é marcada como paga.
- [ ] (RF08, RF09, RF10) Resgate de R$ 1.000 reduz o Guardado para R$ 9.500; resgate
  de R$ 20.000 é rejeitado; excluir o resgate volta a R$ 10.500.
- [ ] (RF05) A lista mostra aportes e resgates dos últimos 12 meses, mais recentes
  primeiro.
- [ ] (RF11) Sem categoria Investimento, "Registrar aporte" fica desabilitado com
  orientação.
- [ ] (RF12) Em out/2026, com Aluguel essencial de R$ 2.000/mês e dívida essencial
  de R$ 500 terminando em jan/2027, a reserva é 6 × 2.000 + 3 × 500 = R$ 13.500.
- [ ] (RF13) Sem itens essenciais, a reserva aparece como "não definida".
- [ ] (RF14) Com projeção só até jan/2027, a página informa 3 meses sem projeção.
- [ ] (RF15) Meta de R$ 50.000 com Guardado de R$ 15.400 mostra 30,8% e falta
  R$ 34.600.
- [ ] (RF16, RF17) Com verba R$ 1.200 e dia 10, em 14/10/2026 o ciclo atual é
  10/10–09/11, por dia = 1.200 ÷ 27 = R$ 44,44, e há 12 ciclos.
- [ ] (RF17) Um aporte recorrente no ciclo não reduz a Sobra para guardar; uma
  conta recorrente de luz reduz.
- [ ] (RF18, RF19) Um ciclo com sobra negativa aparece destacado e entra negativo no
  total.
- [ ] (RF20) Sem verba, a seção mostra convite para configurar.
- [ ] (RF21) Com o endpoint falhando, aparece erro em português e "Tentar novamente".
- [ ] (RF22) `/dia-a-dia` responde 404 e não há referência a `dia_a_dia` no código.
- [ ] `npm run lint` e `npm run typecheck` passam.

## Plano de implementação

1. Migrações: subtipo `investimento`, `essencial`, colunas de `configuracao_reserva`,
   tabela `resgates_investimento` + RLS.
2. Subtipo em `categoria.schema.ts`; campo `essencial` em schemas/actions/forms de
   regra e dívida e nas listas.
3. Query + `GET /api/investimentos` (guardado, movimentações, reserva, meta,
   ciclos); `PATCH /api/investimentos/configuracao`; rotas de resgates.
4. Hook `use-investimentos.ts`; página `/investimentos` e componentes (cards de
   guardado/reserva/meta, movimentações, diálogos de aporte/resgate/configuração,
   ciclos).
5. Item "Investimentos" em `navegacao.ts`.
6. Remover Dia a Dia (página, API, hook, query, flag, proxy, env).
7. Validar critérios manualmente; lint + typecheck.

## Skills relacionadas

- `.agents/skills/projecao-financeira/` — ciclos, reserva sobre transações
  projetadas, meses sem projeção.
- `.agents/skills/database/` — colunas novas, CHECK de subtipo, tabela de resgates.
- `.agents/skills/seguranca/` — RLS da tabela nova, validação no servidor.
- `.agents/skills/arquitetura/` — Route Handlers + queries/actions.
- `.agents/skills/tecnologias/forms/` — formulários de configuração, aporte, resgate e
  campo essencial.
- `.agents/skills/tecnologias/tanstack/` — hook e invalidações.
- `.agents/skills/convencoes/` — nomes em português/snake_case, mensagens pt-BR.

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
