# App de finanças pessoais/PJ — contexto para spec

## Objetivo

App PWA de gestão financeira pessoal, com foco em **planejamento futuro** (ponto fraco declarado do usuário). Não é só registrar o que já foi pago — o diferencial é projetar os próximos meses (contas fixas, contas variáveis, receita PJ) e mostrar quanto vai sobrar e como os gastos estão variando mês a mês.

Usuário é Dev Pleno, PJ (Microempresa, Simples Nacional), recebe via pró-labore + nota fiscal.

## Stack

- **Frontend**: Next.js 15 (App Router), React, Tailwind, shadcn/ui
- **Gráficos**: Recharts ou Tremor (dashboard de projeção/saldo)
- **Forms**: react-hook-form + zod (schemas compartilhados form ↔ API)
- **Tabelas**: TanStack Table (listagem de transações/regras)
- **Data fetching**: TanStack Query + client do Supabase
- **Datas**: date-fns
- **Backend/DB**: Supabase (Postgres + Auth + RLS)
- **PWA**: Serwist (não usar next-pwa — tem bugs conhecidos com App Router)
- **Deploy**: Vercel

## Modelo de dados

### `categories`
- `id` uuid PK
- `nome` string
- `tipo` string (`receita` | `despesa`)

### `recurring_rules`
Regras recorrentes de despesa (contas fixas e semi-fixas). Não representa pagamento, representa a "régua" da recorrência.
- `id` uuid PK
- `categoria_id` FK → categories
- `nome` string (ex: aluguel, contabilidade, luz)
- `tipo_valor` string (`fixo` | `variavel`)
- `valor_fixo` decimal, nullable — preenchido só quando `tipo_valor = fixo`
- `dia_vencimento` int
- `frequencia` string (mensal, anual, etc)
- `data_inicio` date
- `data_fim` date, nullable
- `ativo` boolean

Regra de negócio: para `tipo_valor = variavel` (ex: conta de luz), a projeção futura **não** usa um valor fixo — estima com base na média das últimas N transações reais associadas a essa regra. Isso é o que dá a "variação de gastos futuros" que o usuário quer enxergar.

### `income_sources`
Fontes de renda PJ.
- `id` uuid PK
- `nome` string
- `tipo` string (`prolabore` | `nota_fiscal` | `outro`)
- `valor_bruto` decimal
- `dia_recebimento` int
- `ativo` boolean

### `pj_tax_config`
Percentuais tributários informados manualmente pelo usuário (sem cálculo automático de teto/piso do INSS — decisão explícita, usuário sempre vai informar o percentual). Versionado por vigência para não afetar meses passados quando o percentual mudar.
- `id` uuid PK
- `vigencia_inicio` date
- `vigencia_fim` date, nullable (nulo = vigência atual)
- `inss_percentual` decimal — aplicado sobre `income_sources` do tipo `prolabore`
- `simples_percentual` decimal — aplicado sobre `income_sources` do tipo `nota_fiscal`

### `transactions`
Fato consumado ou projetado (`pago = false` para projeções futuras materializadas sob demanda).
- `id` uuid PK
- `categoria_id` FK → categories
- `recurring_rule_id` FK → recurring_rules, nullable
- `income_source_id` FK → income_sources, nullable
- `data` date
- `mes_referencia` string (ex: "2026-08")
- `valor` decimal (valor bruto do lançamento)
- `valor_liquido` decimal, nullable — calculado quando origem é `income_sources`, cruzando com `pj_tax_config` vigente no mês
- `tipo` string (`receita` | `despesa`)
- `pago` boolean
- `origem` string (`manual` | `gerado`)

RLS: todas as tabelas com `user_id` desde o início (uso pessoal agora, mas deixa pronto pra compartilhar com a Pâmela depois, como no app de hábitos).

## Lógica de projeção (próximo passo a especificar)

Function/query que, dado um mês inicial e N meses futuros:
1. Materializa `recurring_rules` ativas em `transactions` (`pago = false`), usando `valor_fixo` quando `tipo_valor = fixo` e média das últimas transações quando `tipo_valor = variavel`.
2. Materializa `income_sources` em `transactions`, calculando `valor_liquido` com a `pj_tax_config` vigente no mês.
3. Soma receita líquida - despesa por mês = saldo projetado.
4. Compara com média móvel de 3–6 meses anteriores para apontar variação percentual por categoria e no total.

Ainda não decidido: se isso vira uma view materializada com refresh por trigger, ou uma query on-demand direto na API route (volume baixo, uso pessoal — provavelmente query direta é suficiente pra V1).

## Decisões já fechadas

- Sem cálculo automático de teto/piso de INSS — percentual é sempre informado manualmente pelo usuário.
- Contas variáveis (luz, água) usam média histórica na projeção, não valor fixo.
- Alíquotas de imposto são versionadas por vigência, não sobrescritas.

## Em aberto

- Categorização de contas fixas: categoria genérica "fixas" vs. uma categoria por tipo (contabilidade, utilities, aluguel).
- Se a projeção será view materializada ou query on-demand.
- Estrutura de pastas do Next.js (App Router) e organização de `/lib/queries` vs `/lib/schemas`.