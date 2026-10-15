# PRD — Guardadinho

> Primeira spec do projeto: a fonte de verdade sobre produto e requisitos.
> Versionado em `.spec/prd.md`. Gerado via SDD a partir de `contexto.md` e das
> rodadas de clarificação com o usuário (2026-07-06).

## Objetivo / Problema

O usuário (Dev Pleno, PJ Microempresa/Simples Nacional, recebe via pró-labore +
nota fiscal) tem dificuldade em **planejar o futuro financeiro** — não em
registrar o que já foi pago. Guardadinho é um PWA de gestão financeira pessoal
cujo diferencial é projetar os próximos meses (contas fixas, contas variáveis,
receita PJ líquida de impostos) e mostrar quanto vai sobrar e como os gastos
estão variando mês a mês, em vez de só um livro-caixa do passado.

## Escopo

**Dentro do escopo (V1)**
- CRUD de categorias, uma por tipo de conta fixa/variável (não uma categoria
  genérica "fixas" — ver [ADR-002](#adr-002--categorização-por-tipo-não-genérica)).
- CRUD de regras recorrentes (`recurring_rules`): contas fixas e variáveis.
- CRUD de fontes de renda PJ (`income_sources`): pró-labore, nota fiscal, outro.
- CRUD de configuração tributária (`pj_tax_config`), versionada por vigência.
- Lançamento e edição de transações reais (`transactions`).
- Materialização de projeção sob demanda para N meses futuros (ver
  [ADR-001](#adr-001--projeção-via-query-on-demand)).
- Dashboard com saldo projetado por mês e variação de gastos por categoria
  (comparado à média móvel dos 3–6 meses anteriores).
- Autenticação via Supabase Auth (email/senha), RLS por `user_id`, com
  cadastro público de novos usuários (verificação de email obrigatória antes
  da conta ficar ativa — ver
  [ADR-003](#adr-003--autenticação-via-supabase-auth-com-cadastro-público)).
- Auditoria básica de alterações nas entidades principais.

**Fora do escopo (nesta fase)**
- Integração bancária automática / open finance.
- Multi-moeda.
- App mobile nativo (o PWA cobre o uso mobile).
- Notificações push.
- Cálculo automático de teto/piso de INSS (percentual é sempre informado
  manualmente pelo usuário — decisão explícita).
- Cadastro restrito por convite/allowlist — o cadastro é totalmente aberto
  (qualquer pessoa com a URL pode criar conta); não há lista de emails
  pré-aprovados nem aprovação manual.
- Testes automatizados, CI/CD, Docker, staging (ver Restrições).

**Roadmap (pós-V1, ainda não priorizado)**
- Análise de gastos futuros assistida por IA.
- `[NECESSITA CLARIFICAÇÃO: próximo módulo prioritário além deste ainda não
  foi decidido pelo usuário]`

## Personas / Atores

| Persona | Papel | Necessidade principal |
|---------|-------|------------------------|
| Usuário (dono do produto) | Usuário original — Dev Pleno, PJ Microempresa/Simples Nacional | Planejar meses futuros: saber quanto vai sobrar e como os gastos variam |
| Pâmela | Segunda usuária, entra via cadastro público na V1 — conta própria, dados isolados do usuário principal por RLS (`user_id`), não compartilhados | Mesma necessidade do usuário original, com seus próprios dados financeiros |
| Qualquer visitante da URL | Potencial novo usuário — o cadastro é público, não restrito a Pâmela | Criar conta própria via email/senha para começar a usar o produto |

## Histórias de usuário (alto nível)

- **HU01** — Como usuário, quero cadastrar minhas regras recorrentes de
  despesa (fixas e variáveis), para que o sistema saiba quais contas
  recorrentes considerar na projeção.
- **HU02** — Como usuário, quero cadastrar minhas fontes de renda PJ, para
  que o sistema calcule minha receita líquida projetada.
- **HU03** — Como usuário, quero configurar os percentuais tributários
  vigentes (INSS, Simples Nacional), para que o valor líquido das minhas
  receitas seja calculado corretamente por período, sem afetar meses
  passados quando o percentual mudar.
- **HU04** — Como usuário, quero lançar e editar transações reais, para
  manter meu histórico financeiro correto e alimentar a média histórica das
  contas variáveis.
- **HU05** — Como usuário, quero solicitar a projeção dos próximos N meses,
  para visualizar quanto vou ter de saldo e como os gastos estão variando.
- **HU06** — Como usuário, quero ver um dashboard com saldo projetado e
  variação de gastos por categoria, para planejar meu próximo passo
  financeiro com antecedência.

## Stack técnica

- **Linguagem:** TypeScript 5.x
- **Framework:** Next.js 16.2.10 (App Router), React 19.2.4 — versão
  confirmada com o usuário; diverge do "Next.js 15" citado no rascunho
  inicial (`contexto.md`). Esta versão tem breaking changes relevantes vs.
  Next.js clássico — consultar `node_modules/next/dist/docs/01-app/` antes
  de decisões de API não triviais.
- **Gerenciador de pacotes:** npm — proibido pnpm/yarn (único lockfile
  presente no repo).
- **Banco de dados:** Supabase (PostgreSQL + Auth + RLS), projeto criado na
  nuvem, plano free tier.
- **UI:** Tailwind CSS, shadcn/ui
- **Gráficos:** Recharts — substituiu Tremor (ver
  [ADR-032](#adr-032--recharts-como-biblioteca-de-gráficos-revertendo-adr-006-spec-005--adr-004-spec-006--adr-022));
  `@tremor/react` exige `react@^18`, incompatível com `react@19.2.4` usado
  no projeto
- **Forms:** react-hook-form + zod (schema compartilhado form ↔ Route Handler)
- **Tabelas:** TanStack Table
- **Data fetching:** TanStack Query
- **Datas:** date-fns — timezone fixo `America/Sao_Paulo`
- **PWA:** Serwist (não usar `next-pwa` — bugs conhecidos com App Router)
- **Infra / deploy:** Vercel (plano free tier), sem Docker, sem
  docker-compose, sem CI/CD (lint/typecheck rodam só no hook pré-commit
  local, dado que é desenvolvimento solo)

## Modelo de dados

Todas as tabelas abaixo têm `user_id` desde o início, protegidas por RLS —
uso pessoal hoje, mas já pronto para eventual compartilhamento futuro.

### `categories`
- `id` uuid PK · `nome` string · `tipo` string (`receita` \| `despesa`)

### `recurring_rules`
Regra recorrente de despesa (contas fixas e semi-fixas) — representa a
"régua" da recorrência, não um pagamento em si.
- `id` uuid PK · `categoria_id` FK → categories · `nome` string
- `tipo_valor` string (`fixo` \| `variavel`)
- `valor_fixo` decimal, nullable — só quando `tipo_valor = fixo`
- `dia_vencimento` int · `frequencia` string · `data_inicio` date
- `data_fim` date, nullable · `ativo` boolean

Regra de negócio: para `tipo_valor = variavel` (ex: luz), a projeção **não**
usa valor fixo — estima pela média das últimas N transações reais associadas
à regra (ver RF03).

### `income_sources`
Fontes de renda PJ. `tipo = prolabore` foi removido do enum sem migração de
dados — pró-labore hoje é derivado da nota fiscal + `pj_tax_config`, não uma
fonte de renda independente (ver
[ADR-013](#adr-013--pró-labore-é-um-valor-fixo-em-r-não-um-percentual-da-nota-fiscal)
e
[ADR-015](#adr-015--remoção-do-tipo-prolabore-de-income_sources-sem-migração-de-dados)).
- `id` uuid PK · `nome` string · `categoria_id` FK → categories
  ([ADR-021](#adr-021--income_sources-ganha-categoria_id-obrigatória-mesmo-padrão-de-recurring_rules))
- `tipo` string (`nota_fiscal` \| `mei` \| `outro` \| `clt`) — rótulo de UI de
  `nota_fiscal` é "PJ (ME)", valor interno do enum inalterado
  ([ADR-085](#adr-085--relabel-de-nota-fiscal-para-pj-me-sem-renomear-o-valor-do-enum))
- `tipo_valor` string (`fixo` \| `variavel`) — `nota_fiscal` e `mei` aceitam
  `variavel` (estimado pela média das últimas transações reais);
  `outro`/`clt` só aceitam `fixo`, por representarem renda fixa mensal
  ([ADR-012](#adr-012--fontes-de-renda-variáveis-seguem-o-mesmo-padrão-fixovariável-de-recurring_rules),
  [ADR-086](#adr-086--mei-aceita-valor-variável-diferente-de-cltoutros))
- `valor_bruto` decimal, nullable — exclusivo de `tipo = nota_fiscal`
  (`mei`/`outro`/`clt` não têm bruto, só líquido;
  [ADR-088](#adr-088--valor_bruto-exclusivo-de-pj-me-meicltoutros-só-têm-valor_liquido))
- `valor_liquido` decimal, nullable — obrigatório para `tipo != nota_fiscal`
  quando `tipo_valor = fixo` (renda já líquida, sem cálculo via
  `pj_tax_config`); para `mei` variável, é estimado pela média do
  `valor_liquido` histórico, não do bruto
  ([ADR-052](#adr-052--income_sources-ganha-valor_liquido-obrigatório-só-fora-de-nota-fiscal),
  [ADR-087](#adr-087--estimativa-de-mei-variável-usa-média-do-valor_liquido-histórico-não-do-bruto))
- `dia_recebimento` int · `ativo` boolean

### `pj_tax_config`
Percentuais tributários informados manualmente (sem cálculo automático de
teto/piso do INSS), versionados por vigência.
- `id` uuid PK · `vigencia_inicio` date · `vigencia_fim` date, nullable
  (nulo = vigência atual)
- `inss_percentual` decimal — aplicado sobre a parte de `pró-labore` da
  receita `nota_fiscal`
- `simples_percentual` decimal — aplicado sobre `income_sources` do tipo
  `nota_fiscal`
- `valor_prolabore` decimal — valor fixo em R$ do pró-labore, independente
  do valor da nota fiscal em cada mês, versionado na mesma vigência
  ([ADR-013](#adr-013--pró-labore-é-um-valor-fixo-em-r-não-um-percentual-da-nota-fiscal),
  [ADR-014](#adr-014--valor_prolabore-versionado-na-mesma-vigência-de-pj_tax_config))

### `dividas`
Empréstimo/financiamento com parcela fixa e quantidade total de parcelas,
sem cálculo de juros (ver
[ADR-035](#adr-035--dívida-sem-cálculo-de-juros)). Materializa
`transactions` via `divida_id`, mesmo padrão de `recurring_rules`
([ADR-036](#adr-036--dívida-materializa-transactions-via-divida_id-mesmo-padrão-de-recurring_rules)).
- `id` uuid PK · `categoria_id` FK → categories · `nome` string
- `valor_parcela` decimal · `quantidade_parcelas` int · `dia_vencimento` int
- `data_inicio` date · `ativo` boolean
- "Parcelas pagas"/quitação não são colunas persistidas — sempre contadas a
  partir de `transactions` com `divida_id` correspondente e `pago = true`
  ([ADR-037](#adr-037--quitação-de-dívida-derivada-por-contagem-de-transactions-confirmadas-sem-coluna-parcelas-pagas)).

### `configuracao_reserva`
Meta de reserva percentual configurável pelo usuário — uma linha por
usuário, sem vigência histórica (diferente de `pj_tax_config`, pois é um
alvo de exibição prospectivo, não um dado que afeta `valor_liquido` já
materializado;
[ADR-042](#adr-042--nova-tabela-configuracao_reserva-sem-vigência-histórica)).
- `meta_percentual` decimal

### `transactions`
Fato consumado ou projetado (`pago = false` para projeções materializadas).
- `id` uuid PK · `categoria_id` FK → categories
- `recurring_rule_id` FK → recurring_rules, nullable
- `income_source_id` FK → income_sources, nullable
- `divida_id` FK → dividas, nullable
  ([ADR-036](#adr-036--dívida-materializa-transactions-via-divida_id-mesmo-padrão-de-recurring_rules))
- `data` date · `mes_referencia` string (ex: "2026-08")
- `valor` decimal (bruto) · `valor_liquido` decimal, nullable (calculado
  quando origem é `income_sources`, cruzando com `pj_tax_config` vigente)
- `valor_projetado` decimal, nullable — estimativa original guardada na
  geração de transação de regra/fonte `tipo_valor = variavel`, nunca
  sobrescrita depois, usada para medir divergência estimativa vs. real
  ([ADR-027](#adr-027--nova-coluna-valor_projetado-sem-tabela-de-histórico-separada),
  [ADR-028](#adr-028--valor_projetado-fica-null-para-regrasfontes-de-tipo-fixo))
- `fonte_tipo` string, nullable (`nota_fiscal` \| `mei` \| `outro` \| `clt`) —
  método de cálculo do valor líquido da receita; `null` tratado como
  `nota_fiscal` para transações anteriores a esta coluna
  ([ADR-054](#adr-054--transactions-ganha-fonte_tipo-para-registrar-o-método-de-cálculo-do-valor-líquido),
  [ADR-086](#adr-086--mei-aceita-valor-variável-diferente-de-cltoutros))
- `tipo` string (`receita` \| `despesa`) · `pago` boolean
- `origem` string (`manual` \| `gerado`)

### `simulador_cenarios`
Cenário hipotético salvo pelo usuário no Simulador (até 10 por usuário), reversão
pontual de ADR-017/ADR-039 (cenário/simulação deixam de ser sempre efêmeros só para
este módulo;
[ADR-092](#adr-092--cenários-do-simulador-passam-a-ser-persistidos-revertendo-parcialmente-adr-017adr-039)).
- `id` uuid PK · `user_id` uuid FK → auth.users · `nome` string
- `criado_em` timestamptz · `atualizado_em` timestamptz

### `simulador_alteracoes`
Alterações hipotéticas de um `simulador_cenario` — quatro tipos possíveis via coluna
`tipo`, cada um com seu próprio subconjunto de colunas obrigatórias (nenhuma coluna é
obrigatória para todos os tipos, exceto `tipo`/`mes_inicio`).
- `id` uuid PK · `cenario_id` FK → simulador_cenarios, `on delete cascade`
  · `user_id` uuid FK → auth.users
- `tipo` string (`nova_divida` \| `quitacao_divida` \| `informar_renda` \|
  `item_generico`)
- `mes_inicio` string (`"YYYY-MM"`) — sempre obrigatório, mês em que a alteração
  passa a valer
- `nome` string, nullable — obrigatório para `nova_divida` e `item_generico`
- `valor_parcela` decimal, `quantidade_parcelas` int, nullable — obrigatórios só
  para `nova_divida`
- `divida_id` FK → dividas, nullable — obrigatório só para `quitacao_divida`;
  valida-se que a dívida referenciada esteja ativa e pertença ao usuário
- `fonte_id` FK → income_sources, nullable — obrigatório só para `informar_renda`;
  valida-se que a fonte referenciada esteja ativa e pertença ao usuário
- `tipo_transacao` string (`receita` \| `despesa`), nullable — obrigatório só para
  `item_generico`
- `valor` decimal, nullable — obrigatório para `item_generico` (sempre líquido
  direto) e para `informar_renda` (bruto se a fonte referenciada for
  `nota_fiscal`, líquido nos demais tipos — mesma regra de `income_sources`;
  [ADR-101](#adr-101--quarto-tipo-de-alteração-informar_renda-afeta-a-baseline-real-e-cenário-não-é-um-delta))
- `recorrencia` string (`unico` \| `recorrente`), `mes_fim` string, nullable —
  só para `item_generico`

## Restrições

- **Performance:** sem alvo numérico formal — uso pessoal, volume baixo.
- **Segurança:** autenticação Supabase Auth (email/senha, com cadastro
  público, verificação de email obrigatória antes da conta ficar ativa);
  RLS por `user_id`; toda validação de entrada via zod (forms e Route
  Handlers); sem rate limiting formal — o throttling nativo do Supabase nos
  endpoints de Auth é considerado suficiente para o volume esperado, mesmo
  com cadastro aberto; sem CORS/CSP customizado.
- **Compliance:** `[NECESSITA CLARIFICAÇÃO: com o cadastro público trazendo
  a Pâmela como segunda usuária real na V1 (não mais hipótese futura), a
  exigência de LGPD precisa ser formalmente reavaliada — decisão pendente do
  usuário sobre se algum tratamento adicional (ex.: política de privacidade,
  direito de exclusão de conta) é necessário nesta fase]`.
- **Custo:** manter Supabase e Vercel em plano free tier — monitorar limites
  de linhas/storage/requests.
- **Qualidade:** sem testes unitários na V1 (decisão explícita); sem
  Playwright/Cypress (E2E); sem Docker; sem CI/CD; sem revisão de PR formal
  (desenvolvimento solo). Lint (ESLint) e type-check (`tsc --noEmit`)
  bloqueiam commit via hook pré-commit local.
- **Execução da IA:** nunca rodar `next dev`/build/deploy, nem qualquer
  migração destrutiva em produção, sem pedido explícito do usuário.

## Requisitos Funcionais (EARS)

- **RF01** — O sistema DEVE associar todas as entidades de domínio
  (`categories`, `recurring_rules`, `income_sources`, `pj_tax_config`,
  `transactions`) a um `user_id`, protegidas por RLS no Supabase. _(ubíquo)_
- **RF02** — QUANDO o usuário solicitar a projeção de N meses a partir de um
  mês inicial, o sistema DEVE materializar em `transactions`
  (`pago = false`, `origem = gerado`) uma entrada por `recurring_rule` ativa
  e por `income_source` ativa, para cada mês do intervalo, sem duplicar
  entradas já materializadas para o mesmo mês/regra/fonte. _(evento)_
- **RF03** — QUANDO uma `recurring_rule` tiver `tipo_valor = variavel`, o
  sistema DEVE estimar o valor projetado pela média das últimas N
  transações reais (`pago = true`) associadas a essa regra, em vez de usar
  um valor fixo. _(evento)_
- **RF04** — QUANDO uma `transaction` for gerada a partir de um
  `income_source`, o sistema DEVE calcular `valor_liquido` aplicando o
  percentual de `pj_tax_config` vigente no `mes_referencia` daquela
  transação (`inss_percentual` para `prolabore`, `simples_percentual` para
  `nota_fiscal`). _(evento)_
- **RF05** — O sistema DEVE versionar `pj_tax_config` por vigência
  (`vigencia_inicio`/`vigencia_fim`), de modo que alterar o percentual não
  recalcule `valor_liquido` de transações já materializadas em meses
  passados. _(ubíquo)_
- **RF06** — QUANDO o usuário visualizar o dashboard, o sistema DEVE exibir
  o saldo projetado por mês (receita líquida − despesa) e a variação
  percentual de gastos por categoria e no total, comparada à média móvel
  dos 3–6 meses anteriores. _(evento)_
- **RF07** — SE a sessão de autenticação do usuário expirar ou for
  inválida, ENTÃO o sistema DEVE redirecionar para a tela de login sem
  expor dados de nenhuma tabela. _(indesejado)_
- **RF08** — SE uma operação de escrita violar uma policy de RLS (ex:
  tentativa de acessar dado de outro `user_id`), ENTÃO o sistema DEVE
  recusar a operação e propagar um erro tratável pela UI (toast), sem
  expor detalhes internos do Postgres. _(indesejado)_
- **RF09** — O sistema DEVE registrar auditoria básica (quem, o quê, quando)
  das alterações em `recurring_rules`, `income_sources`, `pj_tax_config` e
  `transactions`. _(ubíquo)_

## Requisitos Não-Funcionais

- **RNF01** — O sistema DEVE operar dentro dos limites do plano free tier
  do Supabase e da Vercel.
- **RNF02** — Toda validação de entrada (formulários e Route Handlers) DEVE
  usar zod como única camada de validação.
- **RNF03** — Datas de vencimento, referência e cálculos de projeção DEVEM
  usar o timezone `America/Sao_Paulo`.
- **RNF04** — O hook de pré-commit DEVE bloquear o commit quando lint ou
  type-check falharem.
- **RNF05** — Nenhuma chave/segredo do Supabase DEVE ser commitada no
  repositório — apenas referenciada via `.env.example` sem valores reais.

## Decisões técnicas (ADRs inline)

### ADR-001 — Projeção via query on-demand
- **Contexto:** era preciso decidir entre view materializada + trigger no
  Postgres, ou cálculo direto em Route Handler a cada requisição.
- **Decisão:** projeção é computada e materializada em `transactions` via
  chamada explícita a um Route Handler (query on-demand), sem view
  materializada nem trigger no banco.
- **Motivo:** volume baixo, uso pessoal — a complexidade adicional de uma
  view materializada não se paga na V1.
- **Consequências:** se o volume crescer (ex: uso compartilhado com
  Pâmela), reavaliar a necessidade de cache/materialização no banco.

### ADR-002 — Categorização por tipo, não genérica
- **Contexto:** contas fixas poderiam usar uma única categoria genérica
  "fixas" ou uma categoria por tipo (aluguel, contabilidade, luz).
- **Decisão:** cada conta fixa recebe sua própria categoria.
- **Motivo:** o objetivo central do produto é mostrar variação de gastos
  por categoria — uma categoria genérica esconderia justamente o sinal que
  o usuário quer enxergar.
- **Consequências:** mais categorias para gerenciar, mas granularidade
  necessária para o dashboard de variação.

### ADR-003 — Autenticação via Supabase Auth, com cadastro público
- **Contexto:** cogitou-se um gate simples (código em env var) em vez de
  login real, dado que havia um único usuário. Posteriormente, decidiu-se
  manter Supabase Auth mas sem tela de cadastro — conta criada manualmente
  no painel do Supabase, já que havia um único usuário conhecido. Essa
  decisão foi revertida: a Pâmela passa a ser uma segunda usuária real da
  V1, e o cadastro manual no painel deixou de ser prático como mecanismo de
  onboarding.
- **Decisão:** manter Supabase Auth (email/senha) com **cadastro público**
  totalmente aberto (qualquer pessoa com a URL pode criar conta — sem
  convite/allowlist/aprovação manual), exigindo verificação de email antes
  da conta ficar ativa. RLS por `user_id` continua isolando os dados de cada
  conta, funcionando como desenhado originalmente.
- **Motivo:** evita depender do usuário dono do produto para criar contas
  manualmente no painel do Supabase toda vez que uma nova pessoa
  (começando pela Pâmela) precisar de acesso; RLS por `user_id` já isola os
  dados de cada conta desde a V1, então abrir o cadastro não exige mudança
  de modelo de dados.
- **Consequências:** aumenta a superfície de risco em relação ao cadastro
  restrito (qualquer pessoa pode criar uma conta, mesmo sem ter relação com
  o produto) — aceito porque o Supabase já faz throttling nativo nos
  endpoints de Auth e o volume esperado é baixo; a exigência de LGPD precisa
  ser reavaliada agora que há um segundo usuário real (ver Restrições →
  Compliance, `[NECESSITA CLARIFICAÇÃO]`); a tela de login (spec 001) que
  antes excluía "cadastro público de novos usuários" do escopo precisa de
  uma nova spec de feature para a tela de cadastro em si.

### ADR-004 — Organização de código por tipo técnico
- **Contexto:** era preciso decidir entre organizar `src/lib/` por
  domínio/feature ou por tipo técnico.
- **Decisão:** organização por tipo técnico (`lib/queries`, `lib/schemas`,
  `lib/actions`), com acesso a dados via Route Handlers
  (`app/api/.../route.ts`) consumidos por TanStack Query — não Server
  Actions.
- **Motivo:** preferência explícita do usuário.
- **Consequências:** ver detalhamento em `.agents/skills/arquitetura/`.

### ADR-005 — Login/logout via Route Handler, não chamada direta client-side
- **Contexto:** a doc oficial do Supabase costuma recomendar chamar
  `signInWithPassword` direto de um client no browser. Mantido consistente
  com a ADR-004 (toda mutation passa por Route Handler).
- **Decisão:** `POST /api/auth/login` e `POST /api/auth/logout` usam o
  client server do Supabase (`@supabase/ssr`), chamado de dentro do Route
  Handler.
- **Motivo:** um único padrão de acesso a dado no projeto inteiro, em vez
  de duas formas diferentes de falar com o Supabase.
- **Consequências:** um pouco mais de boilerplate no Route Handler para
  repassar os cookies `Set-Cookie`. _(origem: spec 001-auth-login)_

### ADR-006 — Proteção de rotas via `src/proxy.ts`
- **Contexto:** era preciso decidir entre checagem manual de sessão em
  cada página ou um ponto central de decisão. No Next.js 16,
  `middleware.ts`/`middleware` foi renomeado e é deprecated em favor de
  `proxy.ts`/`proxy` — descoberto ao consultar `node_modules/next/dist/docs/`
  durante a implementação.
- **Decisão:** `src/proxy.ts` intercepta toda requisição, renova a sessão
  perto de expirar e redireciona conforme o estado de autenticação.
- **Motivo:** padrão oficial do Supabase para Next.js App Router (adaptado
  ao nome de arquivo desta versão); evita duplicar checagem de sessão em
  cada página nova.
- **Consequências:** toda rota nova precisa estar coberta pelo matcher de
  `src/proxy.ts` — documentado em `.agents/skills/tecnologias/nextjs/`.
  _(origem: spec 001-auth-login)_

### ADR-007 — Paleta monocromática (zinc), modo claro apenas
- **Contexto:** o produto não tinha paleta de cor definida; pedido do
  usuário foi "modo claro, contraste leve, sem neon".
- **Decisão:** shadcn/ui inicializado com a cor base `zinc`, sem accent
  color separada — botões e foco usam tons de `zinc` escuro, erros usam
  `red-700` só no texto. Sem suporte a dark mode nesta fase (removido do
  scaffold padrão do Next.js).
- **Motivo:** pedido explícito do usuário; evita manter dois temas sem
  necessidade declarada.
- **Consequências:** dark mode futuro exige nova spec/ADR — sem retrofit
  automático. _(origem: spec 001-auth-login)_

### ADR-008 — Retry automático limitado a falhas de rede no login
- **Contexto:** usuário pediu retry automático (até 5x) em caso de erro ao
  logar.
- **Decisão:** o retry se aplica só a falhas de rede/conexão (sem status
  HTTP ou 5xx) — nunca a uma resposta de credencial inválida (401).
- **Motivo:** repetir uma tentativa com a senha errada não muda o
  resultado e só atrasa o feedback ao usuário.
- **Consequências:** a mutation de login precisa distinguir o tipo de erro
  (rede vs. HTTP 401) para decidir se tenta de novo. _(origem: spec
  001-auth-login)_

### ADR-009 — Toggle "ativo" em vez de exclusão para regras e fontes de renda
- **Contexto:** `recurring_rules` e `income_sources` alimentam a projeção
  financeira, que filtra por `ativo = true`. Era preciso decidir entre
  oferecer exclusão definitiva (como em categorias) ou apenas desativação.
- **Decisão:** o único controle de "remover" um registro é o campo `ativo`,
  exposto como switch direto na linha da tabela. Sem botão de exclusão
  definitiva.
- **Motivo:** evita perder histórico de vínculo quando `transactions`
  futuras referenciarem essas regras/fontes por FK, e cobre o caso de uso
  real (pausar uma conta sazonal) sem exigir recriar o cadastro depois.
- **Consequências:** exclusão definitiva, se necessária no futuro, exige
  nova spec/ADR revisitando esta decisão. _(origem: spec
  003-regras-fontes-tributos)_

### ADR-010 — Nova vigência tributária: o Route Handler decide a data, não o client
- **Contexto:** o formulário de configuração tributária precisa registrar
  uma nova vigência sem violar RF05 (nunca sobrescrever/recalcular vigência
  já fechada). Era preciso decidir se o client escolhe `vigencia_inicio` ou
  se o backend decide.
- **Decisão:** o client só envia os percentuais; o Route Handler consulta
  se existe vigência vigente e decide a data (fecha a atual e abre amanhã)
  ou, se for a primeira vigência, aceita a `vigencia_inicio` escolhida pelo
  usuário nesse caso específico.
- **Motivo:** evita que o client precise conhecer o estado do banco para
  montar a requisição corretamente, e fecha a porta para criar uma
  vigência retroativa ou sobreposta por engano no fluxo comum de
  atualização.
- **Consequências:** o Route Handler de `pj_tax_config` tem uma
  responsabilidade a mais que os demais (decidir data), diferente do
  padrão CRUD simples usado em categorias/regras/fontes de renda. _(origem:
  spec 003-regras-fontes-tributos)_

### ADR-011 — Máscara de moeda implementada como componente próprio, sem lib externa
- **Contexto:** nenhum campo monetário existia no projeto até a spec 003.
  Era preciso decidir entre instalar uma lib de máscara (ex:
  `react-number-format`) ou implementar manualmente.
- **Decisão:** `components/ui/currency-input.tsx` usa `Intl.NumberFormat`,
  sem dependência nova, compartilhado entre `valor_fixo` (regras) e
  `valor_bruto` (fontes de renda) e reutilizável pela futura spec de
  transações (campo `valor`).
- **Motivo:** só se justifica instalar uma lib externa se o componente for
  reutilizado em múltiplos lugares; um componente interno único já entrega
  esse reuso sem adicionar dependência.
- **Consequências:** requisitos de máscara mais complexos (multi-moeda,
  hoje fora de escopo) podem exigir revisitar esta decisão. _(origem: spec
  003-regras-fontes-tributos)_

### ADR-012 — Fontes de renda variáveis seguem o mesmo padrão fixo/variável de `recurring_rules`
- **Contexto:** o usuário é PJ com receita de nota fiscal que varia mês a
  mês (ex.: R$ 5.000 num mês, R$ 10.000 no seguinte) — um `valor_bruto`
  único e fixo por fonte de renda representa bem pró-labore, mas não nota
  fiscal variável. O produto já resolve o mesmo problema para despesas
  variáveis via `recurring_rules.tipo_valor = variavel` (RF03, estimativa
  pela média das últimas transações reais).
- **Decisão:** `income_sources` ganha uma coluna `tipo_valor`
  (`fixo` | `variavel`), espelhando `recurring_rules`; `valor_bruto` passa
  a ser nullable, obrigatório só quando `tipo_valor = fixo`. Quando
  `variavel`, a projeção futura estima o valor pela média das últimas
  transações reais recebidas daquela fonte — mesma lógica já usada para
  despesa variável.
- **Motivo:** reaproveita um padrão já validado no produto em vez de criar
  um segundo mecanismo de estimativa; mantém o cadastro simples e adia o
  cálculo de estimativa para a spec de projeção, que é onde ele já precisa
  existir de qualquer forma.
- **Consequências:** exigiu alterar manualmente a tabela `income_sources`
  já criada no Supabase (`ALTER TABLE`, fora do fluxo de migration
  automatizada desta fase). Adia até a spec de projeção qualquer garantia
  de que a estimativa por média funciona bem para receita. _(origem: spec
  003-regras-fontes-tributos)_

### ADR-013 — Pró-labore é um valor fixo em R$, não um percentual da nota fiscal
- **Contexto:** o modelo original tratava pró-labore como uma
  `income_source` independente, tributada isoladamente. Na prática, o
  usuário retira pró-labore da própria nota fiscal — era preciso decidir
  se esse valor acompanha a nota fiscal (percentual) ou é fixo.
- **Decisão:** `pj_tax_config` ganha `valor_prolabore`, um valor fixo em
  reais, independente do valor da nota fiscal em cada mês.
- **Motivo:** reflete a prática comum de manter pró-labore baixo e
  estável (otimização de INSS) e tirar o excedente como distribuição de
  lucros isenta, que é o que varia com a receita.
- **Consequências:** em meses de nota fiscal baixa, `valor_prolabore` pode
  superar o valor bruto da NF, gerando distribuição de lucros negativa —
  tratamento fica para a spec de projeção financeira. _(origem: spec
  004-prolabore-distribuicao-lucros)_

### ADR-014 — `valor_prolabore` versionado na mesma vigência de `pj_tax_config`
- **Contexto:** era preciso decidir entre um mecanismo de vigência próprio
  para o pró-labore ou reaproveitar o já existente para os percentuais
  tributários.
- **Decisão:** `valor_prolabore` é mais uma coluna da mesma linha/vigência
  de `pj_tax_config` — muda pelo mesmo fluxo de fechar a vigência atual e
  abrir uma nova (RF08/RF09, spec 003).
- **Motivo:** evita duas fontes de verdade sobre "quando cada configuração
  tributária valia" e reaproveita a garantia de que mudar a configuração
  não recalcula meses passados (RF05).
- **Consequências:** o usuário não pode mudar só o pró-labore sem também
  reafirmar os percentuais vigentes (e vice-versa) — qualquer mudança em
  um dos três valores fecha e reabre a vigência inteira. _(origem: spec
  004-prolabore-distribuicao-lucros)_

### ADR-015 — Remoção do tipo `prolabore` de `income_sources`, sem migração de dados
- **Contexto:** com pró-labore derivado da nota fiscal + configuração
  tributária, manter `income_sources.tipo = 'prolabore'` criaria duas
  formas conflitantes de representar a mesma coisa.
- **Decisão:** removido `prolabore` do enum de `tipo` em `income_sources`,
  restando `nota_fiscal` e `outro`. Sem rotina de migração de dados — não
  havia registros desse tipo no banco.
- **Motivo:** falta um caso de uso real para pró-labore como fonte de
  renda independente depois desta mudança; manter as duas opções
  confundiria qual delas o cálculo de projeção deveria usar.
- **Consequências:** exigiu `ALTER TABLE` manual no Supabase para
  atualizar a constraint de `tipo` e adicionar `pj_tax_config.valor_prolabore`
  (sem migration automatizada nesta fase). _(origem: spec
  004-prolabore-distribuicao-lucros)_

### ADR-016 — Editar/excluir `pj_tax_config` restrito à vigência atual, sem `[id]` na rota
- **Contexto:** o usuário pediu para corrigir um erro de digitação na
  vigência tributária mais recente sem precisar criar uma vigência nova
  por cima (o que deixaria um registro incorreto no histórico por um
  dia). Era preciso decidir o alcance de "editar"/"excluir": só a
  vigência atual, ou qualquer vigência do histórico.
- **Decisão:** `PATCH`/`DELETE /api/configuracao-tributaria` operam
  sempre sobre a vigência atual (`vigencia_fim IS NULL`) — nunca sobre uma
  vigência já fechada. `PATCH` corrige os valores sem tocar
  `vigencia_inicio`; `DELETE` remove a vigência atual e reabre a anterior
  (ou volta ao estado "nenhuma vigência" se não houver anterior).
- **Motivo:** vigências fechadas continuam imutáveis (RF05: mudar a
  configuração não pode recalcular meses passados); só a vigência ainda
  aberta pode ser corrigida com segurança, já que nenhuma `transaction`
  depende dela ainda (a materialização de projeção é spec futura).
- **Consequências:** se a projeção passar a materializar `transactions` a
  partir da vigência atual antes dela ser fechada, esta decisão precisa
  ser revisitada. _(origem: spec 003-regras-fontes-tributos)_

### ADR-017 — Cenário como parâmetro efêmero da requisição de projeção, não uma entidade persistida
- **Contexto:** o usuário quer simular "e se eu ganhasse X" sem necessariamente
  ter uma fonte de renda cadastrada, sem precisar de uma camada de
  "cenários salvos/nomeados".
- **Decisão:** cenário é só um campo opcional do body de `POST /api/projecao`
  (`valor_bruto` + `categoria_id`); quando presente, ignora `income_sources`
  ativas para aquela execução e gera `transactions` normalmente
  (`origem = 'gerado'`, `income_source_id` nulo).
- **Motivo:** evita construir um sistema de gerenciamento de cenários
  (nomear, salvar, comparar) quando o pedido real é testar um valor
  hipotético rapidamente.
- **Consequências:** não é possível comparar múltiplos cenários salvos
  lado a lado nesta versão; para simular outro valor, o usuário exclui as
  transações geradas do cenário anterior (ainda não pagas) e roda de novo.
  _(origem: spec 005-transacoes-projecao-dashboard)_

### ADR-018 — Receita líquida como transação única, sem colunas novas para o detalhamento
- **Contexto:** pró-labore líquido e distribuição de lucros (spec 004)
  juntos formam o valor líquido recebido, mas são conceitualmente dois
  números.
- **Decisão:** uma única `transaction` por mês por fonte (ou cenário),
  `valor` = bruto, `valor_liquido` = soma dos dois. O detalhamento (INSS,
  Simples, split pró-labore/distribuição) é recalculado a partir de
  `valor` + `pj_tax_config` vigente no `mes_referencia`, nunca persistido.
- **Motivo:** evita duplicar dado 100% derivável, e mantém o schema de
  `transactions` estável, sem colunas específicas de um cálculo que pode
  evoluir.
- **Consequências:** se a vigência atual (ainda aberta) usada para gerar
  uma transação for editada depois (ADR-016), o detalhamento recalculado
  na exibição pode divergir do `valor_liquido` congelado na transação —
  risco já sinalizado na ADR-016 e aceito nesta spec. _(origem: spec
  005-transacoes-projecao-dashboard)_

### ADR-019 — `recurring_rule`/`income_source` variável sem histórico é pulada com aviso, não bloqueia a execução inteira
- **Contexto:** era preciso decidir se a ausência de histórico real de uma
  regra ou fonte variável interrompe toda a materialização ou só aquele
  item.
- **Decisão:** a materialização continua para as demais regras/fontes; o
  item sem histórico é omitido daquele mês e reportado como aviso na
  resposta do endpoint (`avisos: string[]`).
- **Motivo:** falha parcial é preferível a bloquear todo o processo por
  causa de um único item novo sem histórico.
- **Consequências:** o usuário precisa confirmar manualmente ao menos uma
  transação real de cada regra/fonte variável antes que ela apareça nas
  projeções futuras. _(origem: spec 005-transacoes-projecao-dashboard)_

### ADR-020 — "Marcar como paga" edita só o valor, nunca a data
- **Contexto:** era preciso decidir o que fica editável ao confirmar uma
  transação gerada.
- **Decisão:** só o campo `valor` é editável; `data` e `mes_referencia`
  permanecem os originalmente gerados.
- **Motivo:** mantém a integridade do agrupamento mensal (`mes_referencia`)
  usado por toda a lógica de projeção/variação, evitando o risco de
  derivar o mês a partir de uma data editável.
- **Consequências:** se o pagamento realmente ocorreu em outro mês, o
  usuário não tem como refletir isso nesta versão. _(origem: spec
  005-transacoes-projecao-dashboard)_

### ADR-021 — `income_sources` ganha `categoria_id` obrigatória, mesmo padrão de `recurring_rules`
- **Contexto:** `transactions.categoria_id` é obrigatória, mas
  `income_sources` não tinha vínculo com categoria.
- **Decisão:** adicionar `categoria_id` (FK not null) a `income_sources`;
  para o cenário (sem `income_source` cadastrado), o próprio formulário de
  gerar projeção pede a categoria de receita.
- **Motivo:** reaproveita o padrão já usado em `recurring_rules` em vez de
  criar uma exceção.
- **Consequências:** exigiu `ALTER TABLE` manual e preencher `categoria_id`
  das `income_sources` já cadastradas antes de tornar a coluna `NOT NULL`.
  _(origem: spec 005-transacoes-projecao-dashboard)_

### ADR-022 — Gráficos do dashboard como componentes próprios, sem Tremor
- **Contexto:** o PRD (Stack técnica) previa Tremor para os gráficos do
  dashboard. Ao iniciar a implementação, `@tremor/react@3.18.7` (única
  versão publicada) exige `react@^18.0.0` como peer dependency — o projeto
  usa `react@19.2.4` — e a instalação falha (`ERESOLVE`).
- **Decisão:** implementar o gráfico de saldo projetado e o de variação
  por categoria como componentes próprios (SVG/CSS), sem lib externa de
  gráficos — mesmo padrão já usado no projeto para `Dialog`, `Select`,
  `Switch`, `Table` e `CurrencyInput`.
- **Motivo:** instalar uma lib nunca testada contra React 19 seria um
  risco de quebra silenciosa num dashboard financeiro; um componente
  próprio evita a dependência e mantém consistência com o restante do
  projeto.
- **Consequências:** a Stack técnica do PRD ("Gráficos: Tremor") e a skill
  `.agents/skills/tecnologias/tremor/` ficam desatualizadas até serem
  revisadas (recomenda-se `sdd-enhance`). Gráficos mais elaborados no
  futuro exigiriam mais código próprio ou revisitar esta decisão quando
  houver uma versão de Tremor compatível com React 19. _(origem: spec
  005-transacoes-projecao-dashboard)_

### ADR-023 — Chamada única ao Claude, sem tools/agentes
- **Contexto:** era preciso decidir o "tier" de uso da API do Claude para
  a análise de gastos/previsão do dashboard — chamada única, workflow com
  tools, ou um agente (Managed Agents).
- **Decisão:** uma única chamada a `POST /v1/messages` por clique, sem
  ferramentas, sem histórico de conversa multi-turno.
- **Motivo:** a tarefa é bem especificada (analisar um resumo já
  calculado e produzir um texto) — não exige exploração aberta,
  ferramentas próprias, nem um ambiente de execução.
- **Consequências:** um chat livre sobre os próprios dados no futuro
  exigiria revisitar esta decisão numa spec nova. _(origem: spec
  006-dashboard-analise-ia)_

### ADR-024 — `claude-opus-4-8` com thinking adaptativo, sem streaming
- **Contexto:** era preciso escolher o modelo e decidir se a resposta é
  transmitida via streaming.
- **Decisão:** `claude-opus-4-8` com `thinking: {type: "adaptive"}`; sem
  streaming, já que a resposta é um texto curto.
- **Motivo:** decisão do usuário (custo vs. qualidade, mesmo ciente do
  custo maior do Opus); thinking adaptativo é o padrão recomendado para
  qualquer tarefa que envolva raciocínio sobre números.
- **Consequências:** custo por clique mais alto do que um modelo menor
  teria; aceitável dado o uso sob demanda e esporádico. _(origem: spec
  006-dashboard-analise-ia)_

### ADR-025 — Análise de IA efêmera, sem persistência
- **Contexto:** era preciso decidir se cada análise gerada vira um
  registro consultável depois ou não.
- **Decisão:** a análise não é salva — existe só na tela até o usuário
  navegar para outro lugar ou pedir uma nova.
- **Motivo:** decisão do usuário — evita criar uma tabela nova e uma
  camada de CRUD para um recurso sem caso de uso claro de "consultar
  depois" ainda.
- **Consequências:** comparar análises de datas diferentes no futuro
  exigiria revisitar esta decisão. _(origem: spec 006-dashboard-analise-ia)_

### ADR-026 — Primeira integração paga do projeto (Anthropic API)
- **Contexto:** todo o projeto até aqui roda em plano free tier
  (Supabase, Vercel) — a análise com IA introduz o primeiro custo pago
  por uso.
- **Decisão:** aceitar a chamada à Anthropic API como exceção explícita à
  Restrição de free tier do PRD, sem limite de uso ou estimativa de custo
  prévio nesta fase — o uso sob demanda (botão, não automático) já limita
  a frequência ao que o usuário decidir clicar.
- **Motivo:** decisão do usuário, ciente do custo por chamada.
- **Consequências:** sem mecanismo de controle de gasto; se o uso
  crescer, revisitar com um limite ou estimativa de custo. _(origem: spec
  006-dashboard-analise-ia)_

### ADR-027 — Nova coluna `valor_projetado`, sem tabela de histórico separada
- **Contexto:** era preciso guardar o valor estimado original de uma
  transação gerada por regra/fonte variável antes que a confirmação de
  pagamento o sobrescrevesse (ADR-004 da spec 005), para viabilizar a
  métrica de divergência entre estimativa e valor real pedida pelo
  usuário.
- **Decisão:** `transactions` ganha `valor_projetado` (nullable), preenchida
  só na geração de transações de regra/fonte de tipo variável, nunca
  sobrescrita por nenhuma operação posterior.
- **Motivo:** mantém relação 1:1 com a transação já existente, sem exigir
  uma tabela de auditoria genérica só para guardar um valor.
- **Consequências:** transações materializadas antes desta spec não têm
  `valor_projetado` (ficam `null` para sempre) — a métrica de divergência
  só passa a ter dado a partir de transações geradas depois desta
  implementação. _(origem: spec 007-dashboard-maduro-projecao)_

### ADR-028 — `valor_projetado` fica `null` para regras/fontes de tipo fixo
- **Contexto:** era preciso decidir se `valor_projetado` é preenchido
  também para transações de regra/fonte fixa, onde não há estimativa (o
  valor é sempre exato).
- **Decisão:** só transações originadas de `tipo_valor = variavel` recebem
  `valor_projetado`; para `tipo_valor = fixo`, o campo permanece `null`.
- **Motivo:** preencher `valor_projetado = valor_fixo` seria redundante —
  a divergência de um valor fixo é sempre zero por definição.
- **Consequências:** a lista de divergência nunca inclui regras/fontes
  fixas — comportamento esperado, não uma lacuna. _(origem: spec
  007-dashboard-maduro-projecao)_

### ADR-029 — Indicadores mensais novos calculados em memória sobre os dados já lidos
- **Contexto:** `buscarResumoMensal` já lê todas as `transactions` do
  horizonte numa única consulta; cada métrica nova (carga tributária,
  composição de despesas, taxa de poupança, concentração de renda,
  confirmação da projeção) poderia virar uma query própria ao Supabase.
- **Decisão:** essas métricas por mês são derivadas do mesmo array de
  linhas já buscado, sem SELECTs adicionais — só `divergencias` e
  `acumulado_ano` (que exigem dados fora do horizonte de meses) usam
  consultas próprias.
- **Motivo:** volume baixo de dados (RNF01) — multiplicar round-trips ao
  banco por métrica é complexidade e custo desnecessários quando o dado já
  está em memória na mesma função.
- **Consequências:** `buscarResumoMensal` cresce em responsabilidade;
  aceitável no volume atual. _(origem: spec 007-dashboard-maduro-projecao)_

### ADR-030 — Composição de despesas usa `recurring_rules.tipo_valor` via FK existente
- **Contexto:** era preciso saber se uma despesa é fixa ou variável para
  separar os totais de composição de despesas do dashboard.
- **Decisão:** classificação via `transactions.recurring_rule_id` →
  `recurring_rules.tipo_valor`, dado já existente; nenhuma coluna nova.
- **Motivo:** toda despesa do sistema é originada de uma `recurring_rule`
  (sem lançamento avulso) — duplicar esse dado em `transactions` seria
  redundante.
- **Consequências:** se o produto passar a permitir despesa avulsa sem
  `recurring_rule_id` (hoje fora de escopo), essa transação ficaria sem
  classificação fixo/variável. _(origem: spec 007-dashboard-maduro-projecao)_

### ADR-031 — Concentração de renda calculada sobre valor bruto, não valor líquido
- **Contexto:** o saldo/receita do dashboard (spec 005) usa valor líquido;
  era preciso decidir a base de cálculo da concentração de renda.
- **Decisão:** a concentração de renda usa o valor bruto de cada transação
  de receita, não o valor líquido.
- **Motivo:** concentração de renda mede risco de negócio (depender de um
  único cliente/fonte), que existe independentemente de quanto imposto
  incide sobre aquele valor.
- **Consequências:** esse percentual e a taxa de poupança usam bases
  diferentes (bruta vs. líquida) — documentado no contrato da API para não
  confundir na leitura do dashboard. _(origem: spec
  007-dashboard-maduro-projecao)_

### ADR-032 — Recharts como biblioteca de gráficos, revertendo ADR-006 (spec 005) / ADR-004 (spec 006) / ADR-022
- **Contexto:** as ADRs anteriores rejeitaram lib de gráficos porque
  `@tremor/react` exigia React 18 e o projeto usa React 19, causando falha
  de instalação (`ERESOLVE`). O usuário pediu para reabrir essa decisão.
- **Decisão:** adotado `recharts@^3.9.2`, confirmada compatível com
  `react@19.2.4` via `peerDependencies` sem `--legacy-peer-deps` (checado
  no registro do npm em 2026-07-06 e validado por instalação real sem
  erro). Todos os gráficos do dashboard (linha, barra, barra empilhada) e
  as duas listas de categoria/regra foram migrados de SVG próprio para
  Recharts.
- **Motivo:** o fato que motivou as ADRs anteriores (nenhuma lib compatível
  com React 19) não é mais verdadeiro para Recharts — mantê-las seria
  ignorar uma mudança real de contexto técnico.
- **Consequências:** `@tremor/react` continua incompatível e não deve ser
  reconsiderada sem checar `peerDependencies` novamente; a Stack técnica
  deste PRD ("Gráficos: Tremor") e a skill
  `.agents/skills/tecnologias/tremor/` ficam desatualizadas — recomenda-se
  `sdd-enhance` para reconciliar ambas com Recharts. _(origem: spec
  008-recharts-dashboard)_

### ADR-033 — Listas de categoria/regra viram gráficos de barra
- **Contexto:** `VariacaoCategoriaList` e `DivergenciaProjecaoList` eram
  listas HTML porque não havia biblioteca de gráficos disponível quando
  foram criadas (specs 005 e 007).
- **Decisão:** ambas passam a ser gráficos de barra (Recharts), mantendo a
  mesma regra de cor (alerta quando o valor é positivo/acima da média).
- **Motivo:** decisão do usuário — mais consistente visualmente com os
  demais gráficos do dashboard.
- **Consequências:** o valor exato em R$/percentual, antes visível direto
  no texto da lista, agora só aparece no tooltip ao passar o mouse.
  _(origem: spec 008-recharts-dashboard)_

### ADR-034 — Cards de valor único não ganham gráfico
- **Contexto:** era preciso decidir se `SaldoDestaqueCard` e
  `AcumuladoAnoCard` também ganhariam uma representação gráfica (ex.:
  sparkline).
- **Decisão:** ambos continuam como estão — só o número em destaque, sem
  gráfico.
- **Motivo:** decisão do usuário — um card de valor único não tem série de
  dados que justifique virar gráfico.
- **Consequências:** se o usuário quiser tendência visual nesses cards no
  futuro (ex.: sparkline), isso exige uma spec nova revisitando esta
  decisão. _(origem: spec 008-recharts-dashboard)_

### ADR-035 — Dívida sem cálculo de juros
- **Contexto:** dívidas reais (empréstimos, financiamentos) costumam ter juros, e o
  usuário pediu inicialmente "total de juros restante" como indicador no dashboard.
- **Decisão:** a dívida é modelada só com valor de parcela fixo e quantidade total de
  parcelas, sem campo de juros nem cálculo de "custo real"/juros restante nesta
  versão.
- **Motivo:** decisão explícita do usuário na rodada de clarificação — evita
  complexidade de amortização sem um caso de uso imediato bem definido.
- **Consequências:** o indicador "juros restante" mencionado na ideia original do
  usuário não é implementado; se necessário no futuro, exige nova spec/ADR
  revisitando esta decisão. _(origem: spec 009-dividas-compras)_

### ADR-036 — Dívida materializa `transactions` via `divida_id`, mesmo padrão de `recurring_rules`
- **Contexto:** era preciso decidir se as parcelas futuras de uma dívida viram
  `transactions` (como `recurring_rules` já faz) ou se ficam numa consulta separada,
  sem tocar na tabela `transactions`.
- **Decisão:** dívida é uma origem de materialização igual a `recurring_rules`; cada
  parcela futura é uma `transaction` pré-gerada, e a confirmação de pagamento
  reaproveita o mesmo fluxo já existente (`marcarComoPaga`).
- **Motivo:** reaproveita 100% da infraestrutura já validada de materialização e
  confirmação de pagamento, em vez de criar um mecanismo de acompanhamento paralelo
  só para dívidas.
- **Consequências:** `materializar-projecao.ts` cresce em responsabilidade (mais uma
  origem além de `recurring_rules`/`income_sources`); a materialização de dívida
  para ao atingir a quantidade total de parcelas, via janela fixa
  data_inicio/quantidade_parcelas, diferente de `recurring_rules` que só para em
  `data_fim` opcional. _(origem: spec 009-dividas-compras)_

### ADR-037 — Quitação de dívida derivada por contagem de `transactions` confirmadas, sem coluna "parcelas pagas"
- **Contexto:** era preciso guardar quantas parcelas de uma dívida já foram pagas.
- **Decisão:** "parcelas pagas" é sempre contado a partir de `transactions` com
  `divida_id` correspondente e `pago = true`, nunca uma coluna própria persistida em
  `dividas`.
- **Motivo:** evita duas fontes de verdade sobre o mesmo dado — mesmo princípio já
  aplicado no ADR-004 (composição de despesas via FK existente, não coluna
  duplicada).
- **Consequências:** calcular "parcelas restantes"/"quitada" exige uma consulta
  agregada sobre `transactions` a cada leitura, aceitável no volume baixo do projeto
  (RNF01). _(origem: spec 009-dividas-compras)_

### ADR-038 — Toggle "ativo" em vez de exclusão para dívidas
- **Contexto:** dívidas são referenciadas por FK em `transactions` (via `divida_id`),
  mesma situação de `recurring_rules`/`income_sources`.
- **Decisão:** o único controle de "remover" uma dívida é o campo `ativo`; sem
  exclusão definitiva.
- **Motivo:** mesmo motivo do ADR-009 — evita perder o vínculo de `transactions` já
  geradas/confirmadas quando o usuário só quer parar de gerar novas parcelas.
- **Consequências:** desativar uma dívida não quita nem apaga parcelas já geradas;
  só impede novas parcelas futuras. _(origem: spec 009-dividas-compras)_

### ADR-039 — Simulação de Compras efêmera, sem persistência
- **Contexto:** era preciso decidir se cada simulação de compra vira um registro
  consultável depois.
- **Decisão:** a simulação não é salva — existe só na resposta da requisição, mesmo
  padrão do "cenário" de projeção (ADR-017).
- **Motivo:** decisão explícita do usuário — evita criar uma tabela nova e uma camada
  de CRUD para um recurso sem caso de uso claro de "consultar depois" ainda.
- **Consequências:** comparar simulações de datas diferentes no futuro exigiria
  revisitar esta decisão numa spec nova. _(origem: spec 009-dividas-compras)_

### ADR-040 — Critério de recomendação de Compras: menor tempo sem saldo livre negativo
- **Contexto:** era preciso um critério objetivo para escolher entre planos à vista e
  fracionados de compra.
- **Decisão:** um plano só é elegível a recomendado se não deixar o saldo livre
  acumulado negativo em nenhum mês do plano; entre os elegíveis, vence o de menor
  número de meses até concluir a compra.
- **Motivo:** decisão explícita do usuário — prioriza segurança financeira (nunca
  ficar no vermelho) e, dentro disso, a aquisição mais rápida possível.
- **Consequências:** planos que economizariam mais no total (ex.: esperar mais e
  comprar tudo com desconto à vista) não são considerados — o produto não modela
  desconto por pagamento à vista. _(origem: spec 009-dividas-compras)_

### ADR-041 — "Parcelamento" sem cartão de crédito é compra fracionada por item, não dívida com juros
- **Contexto:** o usuário não tem cartão de crédito; "parcelar uma compra" no produto
  não pode assumir um mecanismo de crédito real (financiamento, crediário).
- **Decisão:** "fracionar" uma compra significa comprar um item/fração menor por vez,
  pago integralmente à vista a cada mês, na medida em que o saldo livre permite —
  nunca uma dívida com parcelas fixas e juros.
- **Motivo:** decisão explícita do usuário, reflete a realidade de quem não usa
  cartão de crédito.
- **Consequências:** a simulação de Compras não cria nenhuma `dívida` nova
  automaticamente (ADR-039) — se o usuário quiser registrar o compromisso
  formalmente, cadastra uma dívida manualmente pela tela de CRUD. _(origem: spec
  009-dividas-compras)_

### ADR-042 — Nova tabela `configuracao_reserva`, sem vigência histórica
- **Contexto:** era preciso decidir onde guardar a meta de reserva percentual
  configurável, e se ela precisa do mesmo mecanismo de vigência de `pj_tax_config`.
- **Decisão:** tabela própria com uma linha por usuário, sem `vigencia_inicio`/
  `vigencia_fim` — mudar a meta não precisa preservar o valor histórico usado em
  meses passados, diferente de `pj_tax_config` (RF05).
- **Motivo:** a meta de reserva é um alvo de exibição prospectivo, não um dado que
  afeta o cálculo de `valor_liquido` de transações já materializadas; não existe
  hoje uma tabela de configurações gerais no produto para reaproveitar.
- **Consequências:** se o usuário mudar a meta, gráficos de reserva projetada
  recalculam com o novo percentual mesmo para meses já "projetados" anteriormente —
  comportamento aceito, já que é sempre uma projeção prospectiva, não um registro
  histórico. _(origem: spec 010-dashboard-reserva-fluxo-comprometido)_

### ADR-043 — "Comprometido" restrito a despesas fixas + dívidas, sem variáveis
- **Contexto:** era preciso decidir se despesas variáveis (estimadas pela média
  histórica) contam como "comprometido".
- **Decisão:** só despesas de `recurring_rules` tipo fixo e parcelas de `dividas`
  ativas contam como comprometido; despesas variáveis ficam de fora.
- **Motivo:** decisão explícita do usuário — despesas variáveis são estimativa, não
  um compromisso certo do mês.
- **Consequências:** o valor "livre" exibido pode ser mais otimista do que a
  realidade em meses com despesas variáveis altas — comportamento aceito, coerente
  com a definição de "comprometido" escolhida. _(origem: spec
  010-dashboard-reserva-fluxo-comprometido)_

### ADR-044 — Fluxo de caixa diário deriva de `transactions.data` já existente
- **Contexto:** era preciso decidir se a granularidade diária do fluxo de caixa
  exige uma nova materialização própria, separada da materialização mensal.
- **Decisão:** o fluxo de caixa diário é só uma agregação diferente (por `data`, não
  por `mes_referencia`) sobre as mesmas `transactions` já materializadas pela
  spec 005 — nenhuma coluna ou lógica de materialização nova.
- **Motivo:** `transactions.data` já guarda o dia exato desde a spec 005; criar uma
  materialização diária separada duplicaria lógica já existente.
- **Consequências:** o fluxo de caixa diário só é preciso na medida em que o
  horizonte mensal correspondente já foi materializado. _(origem: spec
  010-dashboard-reserva-fluxo-comprometido)_

### ADR-045 — Materialização automática ao abrir o dashboard quando o horizonte for menor que 90 dias
- **Contexto:** o fluxo de caixa futuro depende de `transactions` já materializadas;
  sem isso, o gráfico de 90 dias ficaria incompleto sempre que o usuário não
  rodasse a projeção manualmente com frequência.
- **Decisão:** `GET /api/dashboard/fluxo-caixa` verifica se o horizonte materializado
  cobre ao menos 90 dias a partir de hoje e, se não cobrir, chama a materialização
  (RF02) automaticamente antes de responder.
- **Motivo:** decisão explícita do usuário — evita que o usuário precise lembrar de
  rodar a projeção manualmente só para ver o fluxo de caixa completo.
- **Consequências:** abrir o dashboard pode disparar uma escrita (materialização);
  aceitável porque reaproveita a mesma regra de deduplicação já garantida pelo RF02,
  sem risco de `transactions` duplicadas. _(origem: spec
  010-dashboard-reserva-fluxo-comprometido)_

### ADR-046 — Meta de reserva editável inline no card do dashboard, sem tela de configurações dedicada
- **Contexto:** não existe hoje uma tela de "Configurações" geral no produto; era
  preciso decidir onde o usuário edita a meta percentual.
- **Decisão:** o percentual é editado diretamente no componente do dashboard que
  exibe a Projeção de Reserva (input inline), sem criar uma tela de configurações
  nova só para este campo.
- **Motivo:** criar uma tela inteira de configurações para um único campo seria
  complexidade não justificada — se mais configurações gerais surgirem no futuro,
  uma tela dedicada pode ser criada revisitando esta decisão.
- **Consequências:** se outras preferências de usuário surgirem depois, esta decisão
  precisa ser revisitada (provável tela de configurações centralizada). _(origem:
  spec 010-dashboard-reserva-fluxo-comprometido)_

### ADR-047 — Novo endpoint `GET /api/dashboard/fluxo-caixa`, em vez de estender `/api/projecao`
- **Contexto:** `GET /api/projecao` (spec 005, estendido pela spec 007) já retorna um
  payload rico consumido pelos gráficos existentes; era preciso decidir se as
  métricas novas entram na mesma resposta ou num endpoint próprio.
- **Decisão:** endpoint novo e dedicado, `GET /api/dashboard/fluxo-caixa`, para as
  métricas de reserva/fluxo de caixa/comprometido.
- **Motivo:** mantém o contrato de `/api/projecao` estável para os componentes já
  existentes (specs 005-008), e evita uma resposta única gigante misturando
  propósitos diferentes (variação de gastos vs. planejamento prospectivo).
- **Consequências:** o dashboard passa a fazer duas chamadas de leitura em vez de
  uma; aceitável dado o volume baixo de dados e uso pessoal (RNF01). _(origem: spec
  010-dashboard-reserva-fluxo-comprometido)_

### ADR-048 — Paleta verde-floresta substitui a paleta monocromática zinc, revertendo ADR-007
- **Contexto:** o produto foi lançado com paleta monocromática zinc, sem accent color e
  sem dark mode (ADR-007), por não ter identidade visual definida. O usuário forneceu
  um pacote de design hifi com paleta e comportamento finais.
- **Decisão:** adotar os tokens de cor verde-floresta (primária), verde-fresco
  (accent), dourado pontual e terracota (alerta), aplicados às 9 telas + shell + login.
- **Motivo:** pedido explícito do usuário; handoff hifi (cores/tipografia finais).
- **Consequências:** ADR-007 passa a ser lida como decisão histórica/substituída. Dark
  mode continua fora de escopo (nenhum token de dark mode foi fornecido no handoff).
  _(origem: spec 011-redesign-visual-verde-floresta)_

### ADR-049 — Tokens CSS renomeados para o vocabulário do protótipo, com variações AA para texto pequeno/indicador
- **Contexto:** os nomes shadcn genéricos (`--foreground`, `--primary`,
  `--muted-foreground`) não capturavam os conceitos do novo design; além disso, o
  cálculo de contraste (WCAG) mostrou que alguns hex literais do protótipo não
  atingem AA em uso de texto pequeno/indicador não-textual.
- **Decisão:** renomear as variáveis CSS para o vocabulário do protótipo (`--ink`,
  `--accent`, `--gold`, `--warn`, `--nav-inactive`, `--divider` etc.) e criar
  variações mais escuras — mesma família de cor — para os contextos que falhavam AA
  (`--ink-muted-text`, `--gold-indicator`, e `--warn-soft-text` ajustado).
- **Motivo:** alinhar o vocabulário de código ao handoff de design e cumprir WCAG AA
  com o menor desvio possível do hex original.
- **Consequências:** implementação precisa aplicar o token correto conforme o
  contexto (texto pequeno/indicador vs. decorativo/grande). _(origem: spec
  011-redesign-visual-verde-floresta)_

### ADR-050 — Dashboard reestruturado em 4 abas, reaproveitando componentes existentes sem nova busca de dados
- **Contexto:** o Dashboard era uma lista vertical única com todas as seções sempre
  visíveis; o protótipo agrupa o conteúdo em 4 abas (Visão geral / Projeção /
  Indicadores / Categorias & dívidas) para reduzir densidade.
- **Decisão:** estado de UI local (aba ativa) no componente de página; nenhum hook,
  query ou endpoint novo — apenas reorganização de onde cada componente já existente
  é renderizado.
- **Motivo:** decisão do usuário (handoff hifi); reduz densidade cognitiva sem
  duplicar lógica de dados já implementada nas specs 005-010.
- **Consequências:** em telas pequenas ainda é preciso rolar dentro de cada aba.
  _(origem: spec 011-redesign-visual-verde-floresta)_

### ADR-051 — Navegação mobile muda de menu off-canvas para barra horizontal fixa no topo, breakpoint customizado 980px
- **Contexto:** a implementação anterior usava um menu off-canvas (`Sheet`) acionado
  por hambúrguer, breakpoint `lg` (1024px). O protótipo usa uma barra horizontal
  rolável, breakpoint 980px.
- **Decisão:** substituir o padrão de interação mobile pelo do protótipo; o
  componente `Sheet` deixa de ser usado na navegação (permanece disponível para
  outros usos futuros).
- **Motivo:** fidelidade pixel-a-pixel ao handoff hifi, confirmada pelo usuário.
- **Consequências:** muda um padrão de interação já implementado; sem testes
  automatizados no projeto, o risco de regressão foi mitigado por verificação manual
  (typecheck/lint). _(origem: spec 011-redesign-visual-verde-floresta)_

### ADR-052 — `income_sources` ganha `valor_liquido`, obrigatório só fora de nota fiscal
- **Contexto:** fontes de renda `outro`/`clt` (CLT e outras rendas fixas) recebem
  renda já líquida — não há bruto→líquido via percentual para elas, diferente de
  `nota_fiscal` (Simples + INSS sobre pró-labore).
- **Decisão:** nova coluna `valor_liquido` (nullable, decimal) em `income_sources`,
  obrigatória (> 0) quando `tipo != 'nota_fiscal'`; `ALTER TABLE` manual no Supabase,
  mesmo padrão de ADR-012/015/021.
- **Motivo:** mantém `valor_bruto` e `valor_liquido` lado a lado para fontes
  `outro`/`clt` (ambos informados manualmente pelo usuário, sem cálculo automático
  entre eles) — decisão explícita do usuário.
- **Consequências:** não havia dado legado a migrar (nenhuma fonte `outro` cadastrada
  antes desta spec); cadastros novos já nascem com a regra. _(origem: spec
  012-fontes-renda-clt-outros)_

### ADR-053 — `tipo_valor` restrito a `fixo` para fontes `outro`/`clt`
- **Contexto:** a estimativa por média histórica (`variavel`, RF03) foi desenhada
  para um único valor por transação (bruto); estendê-la para estimar `valor_liquido`
  de forma independente não tinha caso de uso definido.
- **Decisão:** fontes de renda `outro`/`clt` só aceitam `tipo_valor = fixo`.
- **Motivo:** decisão explícita do usuário — evita abrir um mecanismo de estimativa
  duplo (bruto e líquido) sem necessidade comprovada.
- **Consequências:** renda `outro`/`clt` variável mês a mês (ex.: horas extras CLT)
  exige edição manual do cadastro a cada mudança, ou revisão desta decisão em spec
  futura. _(origem: spec 012-fontes-renda-clt-outros)_

### ADR-054 — `transactions` ganha `fonte_tipo` para registrar o método de cálculo do valor líquido
- **Contexto:** transações de cenário de projeção têm `income_source_id = null`
  (ADR-017); sem uma FK, não havia como a confirmação de pagamento saber se deveria
  recalcular via `pj_tax_config` (nota fiscal) ou aceitar valores manuais
  (outro/clt) só olhando a transação.
- **Decisão:** nova coluna `fonte_tipo` (nullable: `nota_fiscal`|`outro`|`clt`) em
  `transactions`, preenchida na materialização a partir do tipo da fonte de renda ou
  do cenário. Transações de receita anteriores a esta spec ficam `null` e são
  tratadas como `nota_fiscal` (único comportamento que existia até então).
- **Motivo:** evita duas fontes de verdade conflitantes e mantém a confirmação de
  pagamento decidindo sem precisar joinar `income_sources` (que pode não existir no
  caso de cenário).
- **Consequências:** mais uma coluna em `transactions`, que já cresceu em outras
  specs (`valor_projetado`, ADR-027); aceitável por resolver uma ambiguidade real de
  leitura. _(origem: spec 012-fontes-renda-clt-outros)_

### ADR-055 — Cenário de simulação de projeção ganha `tipo`, espelhando `income_sources`
- **Contexto:** o cenário de simulação (ADR-017) simulava só renda estilo nota
  fiscal.
- **Decisão:** o payload de cenário ganha `tipo` (padrão `nota_fiscal` quando
  omitido); quando `outro`/`clt`, exige `valor_liquido` além de `valor_bruto`, sem
  consultar `pj_tax_config`.
- **Motivo:** decisão explícita do usuário — permite simular hipóteses de renda
  CLT/Outro sem cadastrar uma fonte permanente, mesmo objetivo original do cenário
  (ADR-017).
- **Consequências:** o formulário de gerar projeção ganha um campo a mais quando o
  cenário não for nota fiscal. _(origem: spec 012-fontes-renda-clt-outros)_

### ADR-056 — Confirmação de pagamento aceita `valor_liquido` manual condicionado ao `fonte_tipo`
- **Contexto:** confirmar pagamento de uma transação `outro`/`clt` não pode
  recalcular via `pj_tax_config` (não se aplica); o usuário precisa poder registrar o
  valor líquido real recebido.
- **Decisão:** a confirmação de pagamento ganha um parâmetro opcional
  `valor_liquido`, obrigatório quando `fonte_tipo != 'nota_fiscal'` (ou `null`,
  tratado como nota fiscal por ADR-054).
- **Motivo:** decisão explícita do usuário — mantém o padrão de "só o valor é
  editável" (spec 005) estendido para incluir o valor líquido manual quando não há
  tributação a recalcular.
- **Consequências:** a UI de confirmar pagamento exibe um campo a mais quando a
  transação for `outro`/`clt`. _(origem: spec 012-fontes-renda-clt-outros)_

### ADR-057 — Função RPC no Postgres para atomicidade real ao criar/editar regra ou dívida
- **Contexto:** criar/reativar uma `recurring_rule`/`divida` passou a materializar
  transações futuras automaticamente, e editar `valor_fixo`/`valor_parcela` passou a
  propagar o novo valor para transações já geradas — o Supabase (client JS) não
  oferece transação atômica nativa entre a tabela da regra/dívida e `transactions`
  sem uma função no banco.
- **Decisão:** criar uma função RPC por entidade (`fn_upsert_recurring_rule`,
  `fn_upsert_divida`), chamada explicitamente via `supabase.rpc(...)` a partir do
  Route Handler — nunca como trigger automático — que grava a regra/dívida e aplica
  o efeito colateral em `transactions` numa única transação de banco.
- **Motivo:** decisão explícita do usuário — é a única forma de garantir
  "tudo-ou-nada" de verdade; reverter manualmente em TypeScript se a materialização
  falhar não é atômico de verdade (a própria reversão pode falhar).
- **Consequências:** introduz PL/pgSQL como uma segunda linguagem de regra de
  negócio no projeto (até aqui, 100% TypeScript em `lib/actions/`), com lógica de
  geração de meses duplicada entre `materializar-projecao.ts` e as funções RPC —
  risco de divergência entre as duas implementações ao longo do tempo, aceito nesta
  spec. _(origem: spec 013-materializacao-automatica-regras-dividas)_

### ADR-058 — Horizonte de catch-up igual ao mês mais distante já materializado
- **Contexto:** era preciso decidir até quando materializar automaticamente uma
  regra/dívida nova ou reativada — um horizonte fixo (ex.: 90 dias) ou o mesmo
  horizonte que as demais regras/fontes já têm.
- **Decisão:** usa `MAX(mes_referencia)` de `transactions` com `origem = 'gerado'`
  como horizonte-alvo; se não houver nenhuma transação gerada ainda, não materializa
  nada automaticamente.
- **Motivo:** decisão explícita do usuário — iguala a cobertura de todas as
  regras/fontes/dívidas ativas, em vez de introduzir um segundo conceito de
  horizonte (fixo) além do já usado pelo dashboard (ADR-045).
- **Consequências:** se o usuário nunca gerou nenhuma projeção, cadastrar uma regra
  nova não materializa nada. _(origem: spec 013-materializacao-automatica-regras-dividas)_

### ADR-059 — Propagação de edição restrita ao valor, sem tocar outros campos
- **Contexto:** era preciso decidir o alcance de "atualizar transações já geradas"
  ao editar uma regra/dívida — só o valor, ou qualquer campo relevante
  (`dia_vencimento`, `categoria_id`, `data_fim`).
- **Decisão:** só a edição de `valor_fixo`/`valor_parcela` propaga para transações
  não pagas com `mes_referencia >= mês atual`; demais campos só valem para a próxima
  materialização.
- **Motivo:** decisão explícita do usuário — mantém o escopo restrito ao problema
  relatado (valor desatualizado no dashboard), sem abrir uma sincronização geral de
  todos os campos.
- **Consequências:** mudar `dia_vencimento` de uma regra não atualiza transações já
  geradas até a próxima materialização manual. _(origem: spec
  013-materializacao-automatica-regras-dividas)_

### ADR-060 — Função RPC dedicada para atomicidade da edição em massa de receita
- **Contexto:** a edição em massa pode afetar dezenas de transações, cada uma com
  seu próprio recálculo de `valor_liquido` (vigência tributária pode variar por
  mês) — uma falha no meio do lote não pode deixar parte atualizada e parte não.
- **Decisão:** função RPC própria (`fn_editar_receita_em_massa`), reaproveitando o
  mesmo padrão de atomicidade via função Postgres da spec 013 (ADR-057), mas com
  lógica distinta (UPDATE em lote com recálculo por vigência, não INSERT de
  materialização).
- **Motivo:** decisão explícita do usuário — mesma exigência de "tudo ou nada" já
  aplicada à spec 013; o Supabase (client JS) não garante atomicidade nativa entre
  múltiplas linhas com regras de cálculo diferentes por linha.
- **Consequências:** mais uma função PL/pgSQL no projeto, com a mesma lógica de
  `calcular-receita-liquida.ts` portada/duplicada para o banco — mesmo trade-off já
  aceito na spec 013. _(origem: spec 014-edicao-massa-valor-receita-projecoes)_

### ADR-061 — "Cenário" representado como `income_source_id IS NULL` na edição em massa
- **Contexto:** transações de cenário (ADR-017) não têm fonte cadastrada; era
  preciso decidir como oferecê-las como opção selecionável na edição em massa de
  receita.
- **Decisão:** a opção "Cenário (sem fonte)" no seletor filtra
  `income_source_id IS NULL` diretamente, sem introduzir nenhuma coluna ou tabela
  nova para representá-la.
- **Motivo:** reaproveita o modelo de dados já existente (ADR-017); cenário
  continua sem persistência própria.
- **Consequências:** se o usuário rodou cenários diferentes (nota fiscal num mês,
  CLT/Outro noutro) dentro do mesmo intervalo selecionado, o lote pode misturar
  `fonte_tipo` diferentes — tratado corretamente pelo branch por linha da função
  RPC, sem exigir seleção adicional. _(origem: spec
  014-edicao-massa-valor-receita-projecoes)_

### ADR-062 — `valor_projetado` nunca tocado pela edição em massa de receita
- **Contexto:** `valor_projetado` guarda a estimativa original de uma transação
  gerada por regra/fonte variável (ADR-027), usada para medir divergência entre
  estimativa e valor real.
- **Decisão:** a edição em massa atualiza só `valor`/`valor_liquido`, nunca
  `valor_projetado`.
- **Motivo:** ADR-027 já estabelece que esse campo nunca é sobrescrito por
  nenhuma operação posterior — manter a mesma regra aqui evita uma exceção
  pontual.
- **Consequências:** a métrica de divergência (spec 007) continua comparando a
  estimativa original mesmo depois de uma edição em massa. _(origem: spec
  014-edicao-massa-valor-receita-projecoes)_

### ADR-063 — Aba "Indicadores" removida sem substituto
- **Contexto:** os 4 indicadores da aba (carga tributária efetiva, taxa de
  poupança, concentração de renda, confirmado vs. projetado) foram desenhados sob
  o pressuposto de uma única renda tributada (nota fiscal); com múltiplos tipos de
  renda (spec 012), pelo menos a carga tributária efetiva perdeu o significado
  (mistura tributação real com valores manuais de CLT/Outro).
- **Decisão:** remover a aba "Indicadores" inteira e os 4 campos de cálculo
  associados (`carga_tributaria_percentual`, `taxa_poupanca_percentual`,
  `concentracao_renda_percentual`, `percentual_confirmado`) de `SaldoMensal`, sem
  introduzir um indicador substituto.
- **Motivo:** decisão explícita do usuário — evita manter uma aba com métricas que
  não refletem a realidade de múltiplas rendas só para não deixá-la vazia.
- **Consequências:** dashboard passa de 4 para 3 abas (Visão geral / Projeção /
  Categorias & dívidas); um indicador pensado para múltiplas fontes de renda no
  futuro exige uma spec nova, sem reaproveitar os campos removidos. _(origem: spec
  015-revisao-dashboard-proximo-mes)_

### ADR-064 — "Fluxo de caixa futuro" substituído por cards de "próximo mês", com busca independente do Horizonte
- **Contexto:** o gráfico diário de 30/60/90 dias (`calcularFluxoCaixaDiario`,
  ADR-044) raramente era consultado frente a uma pergunta mais direta — "quanto
  vai sobrar mês que vem?". O seletor de "Horizonte" do dashboard pode ser
  configurado para 1 mês, caso em que não haveria "próximo mês" nos dados já
  buscados para o resto da página.
- **Decisão:** remover `FluxoCaixaDiarioChart`/`calcularFluxoCaixaDiario`/campo
  `fluxo_diario` por completo, substituindo por dois cards ("Saldo do próximo
  mês", reaproveitando `SaldoDestaqueCard`, e "Receita/despesa do próximo mês")
  que buscam sua própria janela de 2 meses (atual + seguinte), independente do
  estado do seletor de Horizonte.
- **Motivo:** decisão explícita do usuário — informação mais direta do que um
  gráfico diário; evita acoplar o conceito de "próximo mês" (sempre relevante) ao
  horizonte de visualização escolhido para outras abas.
- **Consequências:** uma chamada de leitura a mais ao carregar o dashboard
  (mesmo trade-off do ADR-047); `garantirHorizonteMinimo` em
  `GET /api/dashboard/fluxo-caixa` reduzido de 90 para 62 dias — suficiente para
  cobrir o mês atual e o seguinte, já que o fluxo diário que exigia 90 dias foi
  removido. _(origem: spec 015-revisao-dashboard-proximo-mes)_

### ADR-065 — Exclusão em massa de projeções via `DELETE` único, sem função RPC
- **Contexto:** diferente das specs 013/014 (que precisaram de função RPC porque
  cada linha tinha um cálculo diferente — materialização, recálculo de valor
  líquido), a exclusão em massa de projeções aplica a mesma condição
  (`origem='gerado' AND pago=false AND id = ANY(ids)`) a todas as linhas de uma
  vez.
- **Decisão:** implementar como uma única instrução `DELETE` no Route Handler,
  via client Supabase normal, sem função RPC.
- **Motivo:** uma instrução SQL única já é atômica no Postgres; introduzir uma
  função RPC seria complexidade não justificada.
- **Consequências:** nenhuma ação manual no Supabase foi necessária para esta
  spec (diferente das specs 013/014). _(origem: spec
  016-gerenciar-exclusao-projecoes)_

### ADR-066 — Proteção server-side reaplica os filtros de exclusão, ignorando o que o client selecionou
- **Contexto:** o client envia uma lista de ids selecionados pelo usuário para
  exclusão em massa; era preciso decidir se o servidor confia nessa lista ou
  revalida.
- **Decisão:** o endpoint de exclusão sempre reaplica `origem='gerado'`,
  `pago=false` e `mes_referencia >= mês atual` no próprio `DELETE`, além de
  filtrar pelos ids recebidos — nunca confia que o client só enviou ids válidos.
- **Motivo:** mesmo princípio já aplicado em toda mutation do projeto (skill
  `seguranca`): o servidor nunca confia cegamente no client.
- **Consequências:** se o client enviar um id inválido (já pago, por exemplo), a
  exclusão simplesmente ignora esse id sem erro — a contagem retornada reflete só
  o que de fato foi apagado. _(origem: spec 016-gerenciar-exclusao-projecoes)_

### ADR-067 — "Gerenciar projeções" vira página dedicada em vez de modal
- **Contexto:** o modal introduzido na spec 016 funciona, mas fica apertado para
  revisar uma lista potencialmente longa de projeções antes de excluir,
  especialmente com ordenação por coluna adicionada.
- **Decisão:** mover "Gerenciar projeções" para uma página própria
  (`/transacoes/projecoes`), removendo o modal (`GerenciarProjecoesDialog`); a
  lógica é dividida entre a página (dados/seleção/exclusão) e um componente de
  tabela puro (`ProjecoesTable`).
- **Motivo:** decisão explícita do usuário — mais espaço de tela para uma tabela
  que pode crescer (todas as projeções futuras de todos os meses).
- **Consequências:** nenhuma mudança de contrato de API ou regra de negócio —
  só a casca de UI/rota muda. _(origem: spec 017-gerenciar-projecoes-pagina-dedicada)_

### ADR-068 — Rota de gerenciar projeções fora do menu lateral, sem bloqueio técnico de acesso direto
- **Contexto:** era preciso decidir se `/transacoes/projecoes` vira um item de
  navegação principal (Sidebar) ou permanece uma ação acessível só a partir da
  tela de Transações.
- **Decisão:** a rota não entra em `NAV_ITEMS` do Sidebar; o único caminho
  "oficial" é o botão em Transações, mas a rota continua tecnicamente acessível
  por URL direta, sem guard adicional.
- **Motivo:** decisão explícita do usuário — mantém o menu principal enxuto
  (ação de manutenção pontual, não uma seção do dia a dia do produto) sem
  introduzir um mecanismo de bloqueio de rota inédito no projeto.
- **Consequências:** quem souber a URL acessa direto — aceitável, já que não há
  dado sensível adicional exposto além do que a tela de Transações já mostra.
  _(origem: spec 017-gerenciar-projecoes-pagina-dedicada)_

### ADR-069 — Reversão do ADR-045: materialização automática removida do carregamento do dashboard
- **Contexto:** o ADR-045 fazia o dashboard materializar automaticamente até um
  horizonte mínimo (originalmente 90 dias, spec 010; ajustado a 62 dias, spec
  015), para que o usuário nunca precisasse lembrar de gerar a projeção
  manualmente. Na prática, isso trouxe um efeito colateral indesejado: qualquer
  limpeza manual de `transactions` — via SQL direto ou via "Gerenciar
  projeções" (specs 016/017) — era desfeita automaticamente na próxima visita
  ao dashboard, porque o sistema não distinguia "nunca materializado" de
  "materializado e apagado de propósito".
- **Decisão:** remover a chamada a `garantirHorizonteMinimo` (e os helpers
  exclusivos dela, `contarMesesEntre`/`MAX_MESES_PROJECAO`) de
  `GET /api/dashboard/fluxo-caixa`; a única forma de materializar passa a ser o
  clique explícito em "Gerar projeção" (RF02 do PRD) ou os gatilhos de CRUD de
  regra/dívida da spec 013 (não alterados). `ADR-045` passa a ser lido como
  decisão histórica/substituída por esta.
- **Motivo:** decisão explícita do usuário — prioriza previsibilidade e
  controle manual sobre a conveniência de nunca precisar clicar em um botão;
  também remove um efeito colateral de escrita numa rota `GET`, melhorando a
  semântica REST do endpoint.
- **Consequências:** o usuário precisa lembrar de clicar em "Gerar projeção"
  após qualquer limpeza de dados ou periodicamente; os cards do dashboard
  (`SaldoDestaqueCard`, `ComprometidoLivreCard`, `ReservaDestaqueCard`) passam a
  exibir mensagens de estado vazio convidando explicitamente essa ação.
  _(origem: spec 018-remover-materializacao-automatica-dashboard)_

### ADR-070 — Remoção completa da análise por IA, sem feature flag; reversão dos ADR-023 a ADR-026
- **Contexto:** o ADR-023 a ADR-026 (spec 006) introduziram a análise de gastos
  gerada por IA como a primeira integração paga do projeto (chamada única ao
  Claude por clique, sem tools, sem persistência), sem limite de uso ou
  estimativa de custo definidos. O usuário decidiu não usar essa capacidade por
  enquanto, sem previsão de retomada.
- **Decisão:** remover por completo o endpoint `POST /api/dashboard/analise`, a
  lógica de chamada à Anthropic API, o componente de UI associado, a
  dependência `@anthropic-ai/sdk` e a variável `ANTHROPIC_API_KEY` — não
  esconder atrás de uma feature flag nem manter a rota respondendo erro fixo.
  `ADR-023` a `ADR-026` passam a ser lidos como decisões históricas/revertidas
  por esta.
- **Motivo:** convenção do projeto de não usar feature flags nem shims de
  compatibilidade para código não utilizado; reintroduzir a análise por IA no
  futuro, se necessário, é uma nova spec com o contexto de então (modelo,
  custo, UX), não uma reativação de flag.
- **Consequências:** o projeto deixa de ter qualquer integração paga ativa;
  nenhuma tabela precisou de limpeza, pois a análise nunca foi persistida
  (ADR-025). _(origem: spec 019-remover-ia-fixar-horizonte-dashboard)_

### ADR-071 — Horizonte do Dashboard fixado em 12 meses, sem estado configurável
- **Contexto:** o Dashboard mantinha um seletor "Horizonte" (botões +/-,
  1–12 meses, padrão 6) que controlava quantos meses eram buscados e
  exibidos; o usuário quis eliminar essa decisão do dia a dia.
- **Decisão:** fixar a busca do Dashboard sempre em 12 meses (o teto que o
  próprio seletor já impunha), como constante no componente, sem UI de
  ajuste. O campo "Quantos meses (1–12)" do diálogo "Gerar projeção" em
  Transações (materialização, RF02 do PRD) não foi alterado — é uma feature
  distinta, fora do escopo desta decisão.
- **Motivo:** decisão explícita do usuário — reduz uma decisão do dia a dia
  sem reduzir a informação disponível (12 já era o máximo permitido).
- **Consequências:** se o usuário quiser ajustar o horizonte de visualização
  no futuro, isso exige uma nova spec revisitando esta decisão; o card
  "próximo mês" continua com busca independente (ADR-064, não afetado).
  _(origem: spec 019-remover-ia-fixar-horizonte-dashboard)_

### ADR-072 — Cadastro e redefinição de senha usam mensagem sempre genérica quando o email já existe/não existe
- **Contexto:** tanto o cadastro quanto o "esqueci minha senha" recebem um
  email como entrada; uma resposta diferente para "email já cadastrado" vs.
  "email disponível" (ou "existe" vs. "não existe") permitiria a qualquer
  visitante descobrir quais emails têm conta no Guardadinho.
- **Decisão:** `/api/auth/signup` e `/api/auth/forgot-password` sempre
  retornam sucesso ao client, independentemente do resultado real da
  chamada ao Supabase relacionada à existência do email.
- **Motivo:** evita enumeração de usuários sem exigir infra extra (CAPTCHA,
  rate limiting) — escolha de design da resposta, não de proteção ativa.
- **Consequências:** quem erra o próprio email ao se cadastrar ou pedir
  redefinição não recebe aviso direto disso — só percebe que o email nunca
  chega. _(origem: spec 020-cadastro-recuperacao-senha)_

### ADR-073 — Confirmação de cadastro e redefinição de senha autenticam automaticamente, sem exigir novo login
- **Contexto:** ao clicar tanto no link de confirmação de cadastro quanto
  no link de redefinição de senha, o Supabase já estabelece uma sessão via
  `exchangeCodeForSession` antes de qualquer ação seguinte — descartá-la
  exigiria um `signOut` deliberado sem benefício de segurança adicional.
- **Decisão:** em ambos os fluxos, o usuário permanece autenticado após a
  troca do código por sessão; cadastro confirmado vai direto para `/`,
  redefinição de senha vai para `/reset-password` (definir a nova senha) e
  só então para `/`.
- **Motivo:** é o comportamento nativo do `@supabase/ssr` com PKCE; quem
  clicou no link já provou controle sobre o email.
- **Consequências:** um dispositivo compartilhado com a aba aberta após
  confirmar/redefinir fica com sessão ativa — mesmo risco de qualquer login
  bem-sucedido hoje. _(origem: spec 020-cadastro-recuperacao-senha)_

### ADR-074 — Troca de senha autenticado não exige a senha atual
- **Contexto:** um padrão comum em telas de "trocar senha" é pedir a senha
  atual como confirmação extra, mesmo com sessão já autenticada.
- **Decisão:** `/account` pede apenas a nova senha e a confirmação — não
  pede a senha atual.
- **Motivo:** a sessão autenticada via cookie já é a garantia de identidade
  usada em toda mutation do app; exigir a senha atual adicionaria fricção
  sem requisito de segurança que a justifique nesta fase.
- **Consequências:** numa sessão aberta em dispositivo compartilhado, dá
  pra trocar a senha sem confirmar a atual — mesmo nível de risco de
  qualquer outra mutation nessa condição. _(origem: spec
  020-cadastro-recuperacao-senha)_

### ADR-075 — Nomenclatura das rotas de autenticação em inglês, consistente com `/login`
- **Contexto:** a convenção geral do projeto usa português para rotas de
  domínio ligadas a tabelas, mas a única rota de autenticação existente até
  então (`/login`) já estava em inglês.
- **Decisão:** as novas rotas de autenticação seguem o padrão em inglês:
  `/signup`, `/forgot-password`, `/reset-password`, `/account`,
  `/auth/callback`.
- **Motivo:** consistência com `/login` — misturar inglês e português nas
  telas de autenticação seria mais inconsistente do que divergir
  pontualmente da convenção de rotas de domínio (tabelas de dado
  financeiro, não autenticação).
- **Consequências:** rotas de autenticação ficam com convenção de idioma
  própria, diferente do restante do app. _(origem: spec
  020-cadastro-recuperacao-senha)_

### ADR-076 — Dívidas vs. contas recorrentes por extensão de `buscarResumoMensal`, sem endpoint novo
- **Contexto:** era preciso decidir se os novos valores de despesa por origem
  (dívida vs. conta recorrente) por mês entram na mesma consulta já usada por
  `buscarResumoMensal` ou num endpoint dedicado (padrão já usado no ADR-047
  para métricas de reserva/fluxo de caixa).
- **Decisão:** adicionar `divida_id` ao SELECT já existente de
  `buscarResumoMensal` e derivar os quatro campos novos
  (`despesas_dividas_pagas`, `despesas_dividas_projetadas`,
  `despesas_recorrentes_pagas`, `despesas_recorrentes_projetadas`) por mês em
  memória, sem nova consulta ao Supabase nem endpoint novo — os dados entram
  na resposta já existente de `GET /api/projecao`.
- **Motivo:** o horizonte (12 meses a partir do mês atual) e a fonte de dados
  (`transactions`) já são exatamente os mesmos usados por `SaldoMensal`;
  criar um endpoint novo duplicaria a mesma consulta cara já existente, ao
  contrário do caso do ADR-047 (que usava uma janela/fonte diferente).
- **Consequências:** `buscarResumoMensal` cresce mais uma responsabilidade —
  mesmo trade-off já aceito no ADR-029. _(origem: spec
  021-dashboard-dividas-vs-recorrentes)_

### ADR-077 — Total de dívidas do ano como campo agregado na API, não calculado no componente
- **Contexto:** era preciso decidir se a soma dos 12 meses de despesas de
  dívida é feita no backend (novo campo em `ResumoMensal`) ou no componente
  de UI (reduzindo sobre `saldo_por_mes` já recebido pelo client).
- **Decisão:** novo campo `total_dividas_horizonte` em `ResumoMensal`,
  calculado no mesmo lugar que já centraliza `acumulado_ano`
  (`lib/queries/projecao.ts`).
- **Motivo:** mantém a lógica de agregação centralizada na camada de
  queries, mesmo padrão de `acumulado_ano`, evitando duplicar a soma em cada
  componente que precisar do total.
- **Consequências:** nenhuma relevante — cálculo trivial sobre dado já em
  memória. _(origem: spec 021-dashboard-dividas-vs-recorrentes)_

### ADR-078 — "Conta recorrente" inclui fixas e variáveis, critério mais amplo que "comprometido"
- **Contexto:** o critério de "comprometido" já existente no dashboard
  (ADR-002/ADR-043, spec 010) exclui despesas variáveis por serem
  estimativa, não compromisso certo. Era preciso decidir se a comparação
  dívida vs. conta recorrente usa o mesmo critério.
- **Decisão:** para essa comparação (que mede gasto real por origem, não
  compromisso garantido), "conta recorrente" = toda despesa com
  `recurring_rule_id` preenchido, sem distinguir `tipo_valor`.
- **Motivo:** decisão explícita do usuário — o objetivo é comparar dívida
  vs. recorrente como categorias de origem do gasto, não medir compromisso
  garantido do mês.
- **Consequências:** este critério é intencionalmente mais amplo que o de
  "comprometido" usado em outras partes do dashboard (spec 010) — os dois
  números não são diretamente comparáveis entre si. _(origem: spec
  021-dashboard-dividas-vs-recorrentes)_

### ADR-079 — Card "Projetado" de dívidas/recorrentes passa a ser do mês seguinte, não do mês atual
- **Contexto:** a spec 021 exibia o valor projetado do mês atual junto ao
  pago do mês atual no mesmo card; o usuário pediu para separar em dois
  cards e mudar o "projetado" para o mês que vem.
- **Decisão:** o card de "Projetado" usa o mês seguinte ao atual
  (`saldoProximoMes`/`dataProximoMes`, já buscado independentemente do
  horizonte de 12 meses, ADR-064), num card separado do de "Pago" (mês
  atual); o valor projetado do mês atual deixa de ser exibido em qualquer
  lugar.
- **Motivo:** decisão explícita do usuário — mais consistente com os demais
  cards do dashboard que já mostram "próximo mês" como o horizonte
  prospectivo mais próximo e relevante (`SaldoDestaqueCard`,
  `ReceitaDespesaProximoMesCard`), em vez de projetado "residual" do mês
  corrente.
- **Consequências:** quem quiser ver o projetado do mês atual precisa olhar
  o gráfico anual (`DividasRecorrentesChart`), que soma pago+projetado por
  mês sem separar os dois. _(origem: spec
  022-dashboard-dividas-pago-projetado-proximo-mes)_

### ADR-080 — Função RPC dedicada para quitação antecipada de dívida
- **Contexto:** a quitação antecipada toca a dívida e potencialmente várias
  `transactions` (atualização e exclusão) e, quando aplicável, a própria
  confirmação de pagamento — exige atomicidade real entre múltiplas tabelas.
- **Decisão:** criar `fn_quitar_antecipadamente_divida`, chamada
  explicitamente via `supabase.rpc(...)`, nunca como trigger — mesmo padrão
  do ADR-057.
- **Motivo:** reaproveita um padrão já validado no projeto; o client
  Supabase não garante transação atômica multi-tabela sem uma função de
  banco.
- **Consequências:** mais uma função PL/pgSQL no domínio de dívidas, ao
  lado de `fn_upsert_divida`. _(origem: spec
  023-quitacao-antecipada-dividas)_

### ADR-081 — Parcelas recalculadas na quitação antecipada sempre uniformes, sem parcela residual
- **Contexto:** era preciso decidir como tratar o resto de arredondamento
  ao dividir o saldo restante entre as parcelas recalculadas após uma
  quitação antecipada.
- **Decisão:** em ambas as estratégias de recálculo (manter valor da
  parcela ou manter quantidade de parcelas), todas as parcelas restantes
  recebem o mesmo valor uniforme, aceitando uma pequena diferença de
  centavos entre a soma das parcelas e o saldo restante exato.
- **Motivo:** decisão explícita do usuário — evita introduzir o conceito de
  "parcela final diferente" e mantém compatibilidade com o campo único
  `valor_parcela` já existente em `dividas`, sem exigir valor individual
  por transação.
- **Consequências:** a soma exata das parcelas recalculadas pode divergir
  do saldo restante em poucos centavos; aceito como simplificação.
  _(origem: spec 023-quitacao-antecipada-dividas)_

### ADR-082 — Sem histórico de quitações antecipadas de dívida
- **Contexto:** era preciso decidir se cada quitação antecipada vira um
  registro consultável depois (quando/quanto foi abatido).
- **Decisão:** nenhuma tabela/coluna nova para esse histórico — só o
  estado atual recalculado (`valor_parcela`, `quantidade_parcelas`,
  `transactions` ajustadas) é mantido.
- **Motivo:** decisão explícita do usuário, mesmo espírito do critério já
  usado para "parcelas pagas" de dívidas — evita duplicar dados/fontes de
  verdade sem um caso de uso definido de "consultar depois".
- **Consequências:** não é possível auditar depois quanto foi abatido
  antecipadamente em cada operação; só o estado final é visível. _(origem:
  spec 023-quitacao-antecipada-dividas)_

### ADR-083 — Quitação antecipada restrita a dívidas ativas
- **Contexto:** dívidas inativas (`ativo = false`) podem ter parcelas
  futuras já materializadas.
- **Decisão:** quitação antecipada só é permitida para dívidas com
  `ativo = true`; a ação fica indisponível para dívidas inativas.
- **Motivo:** decisão explícita do usuário — simplifica o caso de uso e
  evita ambiguidade sobre reativar implicitamente uma dívida pausada ao
  tentar quitá-la.
- **Consequências:** o usuário precisa reativar a dívida (catch-up do
  ADR-058) antes de poder quitá-la antecipadamente. _(origem: spec
  023-quitacao-antecipada-dividas)_

### ADR-084 — Prévia da quitação antecipada calculada no client, reaproveitando a fórmula do RPC
- **Contexto:** era preciso decidir onde calcular a prévia do novo plano
  de parcelas — no client (TypeScript) ou via uma chamada prévia de
  "simulação" ao backend.
- **Decisão:** a prévia é calculada inteiramente no client, com a mesma
  fórmula aritmética simples aplicada pelo RPC, sem endpoint de simulação
  adicional.
- **Motivo:** a fórmula é trivial (poucas linhas); evita um endpoint extra
  só para prévia. Mesmo trade-off já aceito no ADR-057 (lógica duplicada
  entre TypeScript e PL/pgSQL).
- **Consequências:** qualquer mudança futura na fórmula de recálculo
  precisa ser replicada em dois lugares (client e RPC) — mesmo risco já
  aceito anteriormente. _(origem: spec 023-quitacao-antecipada-dividas)_

### ADR-085 — Relabel de "Nota fiscal" para "PJ (ME)" sem renomear o valor do enum
- **Contexto:** o rótulo "Nota fiscal" não deixa claro que se trata do regime PJ
  Microempresa/Simples Nacional, mas o valor interno `nota_fiscal` já é usado em
  várias camadas (schema, `fonte_tipo` de transações, lógica de materialização).
- **Decisão:** mudar apenas o texto exibido na UI para "PJ (ME)"; manter
  `nota_fiscal` como valor interno do enum em `income_sources.tipo` e
  `transactions.fonte_tipo`.
- **Motivo:** decisão explícita do usuário — renomear o valor do enum exigiria
  migração de dados e atualização de constraints sem nenhum ganho funcional, já que
  o valor interno nunca é exposto diretamente ao usuário fora dos rótulos mapeados.
- **Consequências:** todo texto de UI que usa o rótulo de `nota_fiscal` foi
  atualizado; código e nomes de coluna continuam usando `nota_fiscal` como
  identificador técnico, uma pequena divergência entre nome de código e nome de
  produto, aceita pelo usuário. _(origem: spec 024-modos-recebimento-salario)_

### ADR-086 — MEI aceita valor variável, diferente de CLT/Outros
- **Contexto:** CLT/Outros (spec 012, ADR-053) foram restritos a
  `tipo_valor = fixo` por representarem salário/renda fixa mensal. MEI, por outro
  lado, pode ter faturamento variável mês a mês, mesmo sem tributação calculada.
- **Decisão:** `mei` é adicionado ao mesmo grupo de `nota_fiscal` para fins de
  `tipo_valor = variavel`; `outro`/`clt` continuam restritos a `fixo`, sem mudança.
- **Motivo:** decisão explícita do usuário — MEI variável é um caso de uso real
  identificado na clarificação da spec 024, enquanto CLT/Outros seguem
  representando renda fixa por definição de produto.
- **Consequências:** a materialização precisa de um caminho de estimativa por
  média histórica que não existia para tipos não-tributados (ADR-087), aumentando
  levemente a complexidade do branch de fontes não-PJ(ME) em
  `materializar-projecao.ts`. _(origem: spec 024-modos-recebimento-salario)_

### ADR-087 — Estimativa de MEI variável usa média do valor líquido histórico, não do bruto
- **Contexto:** a estimativa por média já existente (`buscarUltimasTransacoesReais`)
  lia apenas a coluna `valor` (bruto) das últimas transações reais, pensada para
  fontes tributadas onde bruto→líquido é recalculado via `pj_tax_config`. MEI
  variável não tem esse cálculo.
- **Decisão:** para fontes `mei` com `tipo_valor = variavel`, a estimativa do mês
  usa a média do `valor_liquido` das últimas transações reais confirmadas, não a
  média do `valor` bruto.
- **Motivo:** decisão explícita do usuário — como não há `pj_tax_config` para MEI, a
  única grandeza que faz sentido projetar é o líquido histórico realmente recebido.
- **Consequências:** `buscarUltimasTransacoesReais` ganhou um parâmetro opcional de
  coluna (`valor` ou `valor_liquido`), extensão aditiva sem impacto nas demais
  chamadas (regras recorrentes, PJ (ME)). _(origem: spec
  024-modos-recebimento-salario)_

### ADR-088 — `valor_bruto` exclusivo de PJ (ME); MEI/CLT/Outros só têm `valor_liquido`
- **Contexto:** o cadastro de fonte de renda exigia `valor_bruto` para qualquer
  tipo de valor fixo, inclusive `outro`/`clt`, mas nenhum cálculo em
  `materializar-projecao.ts` ou `marcarComoPaga` usava esse bruto para tipos
  não-tributados — um campo coletado sem propósito, herdado do schema anterior à
  spec 012.
- **Decisão:** `valor_bruto` passa a ser exigido/exibido apenas quando
  `tipo = 'nota_fiscal'`. Para `mei`/`outro`/`clt`, o cadastro pede só
  `valor_liquido`; ao gerar ou editar a transação, `transactions.valor` recebe o
  mesmo valor de `valor_liquido` para esses três tipos.
- **Motivo:** decisão explícita do usuário, alinhada ao objetivo original da spec
  012 ("o valor que ele recebe já é líquido") — o bruto nunca foi usado nesses
  casos e só duplicava a entrada de dados do usuário.
- **Consequências:** a tela de transações mostra o mesmo número nas colunas
  "Valor" e "Valor líquido" para receitas MEI/CLT/Outros. Somatórios de saldo que
  já usam o padrão `valor_liquido ?? valor` (`queries/projecao.ts`) continuam
  corretos sem mudança, pois os dois campos passam a ser idênticos para esses
  tipos. _(origem: spec 024-modos-recebimento-salario)_

### ADR-089 — Filtro por tipo aplicado nos 4 pontos de seleção de categoria, fechando uma inconsistência existente
- **Contexto:** os campos de categoria de regra recorrente, dívida e fonte de
  renda listavam categorias de qualquer tipo (sem filtro); só o campo de
  cenário de projeção já filtrava para `receita`. Nenhuma spec anterior havia
  definido esse comportamento como intencional.
- **Decisão:** os 4 pontos passam a filtrar por tipo (`despesa` para regra
  recorrente e dívida; `receita` para fonte de renda e cenário de projeção),
  unificando o comportamento.
- **Motivo:** decisão explícita do usuário — sem o filtro, seria possível criar
  ou selecionar uma categoria de tipo incompatível com aquele cadastro.
- **Consequências:** categorias já vinculadas hoje a um registro com tipo
  "incoerente" (ex.: uma dívida referenciando uma categoria de tipo `receita`)
  ficam ausentes da lista ao reabrir o formulário de edição — sem migração de
  dados. _(origem: spec 026-categorias-on-demand)_

### ADR-090 — Seleção de categoria customizada com `@radix-ui/react-popover`, não `<select>` nativo
- **Contexto:** o `<select>` nativo usado no projeto não suporta conteúdo
  interativo (um botão de editar) dentro de uma opção em nenhum navegador. Era
  preciso escolher entre construir um popover 100% próprio (padrão já usado
  para `CurrencyInput`, ADR-011) ou adotar uma lib headless para
  posicionamento, foco e fechamento por clique fora/Esc.
- **Decisão:** adotado `@radix-ui/react-popover` (confirmado compatível com
  `react@19.2.4` via `peerDependencies`, sem `--legacy-peer-deps`) para o
  container do dropdown de categoria; a lista e os botões de ação
  (selecionar/editar) são markup próprio dentro do popover, sem usar um
  componente de listbox/select da Radix.
- **Motivo:** decisão explícita do usuário — reimplementar foco/Esc/clique-fora
  à mão é mais risco de acessibilidade do que adotar uma lib madura já
  validada como compatível com a stack; Popover (em vez de Select) evita
  quebrar a semântica ARIA de um listbox nativo, já que um botão de editar
  dentro do papel de "opção" não é um padrão válido de listbox.
- **Consequências:** primeira dependência de UI headless do projeto — abre
  precedente para reaproveitar primitivos Radix em vez de sempre construir do
  zero. O painel do popover renderiza sem `Popover.Portal`: como o formulário
  de categoria aberto por cima é um `<dialog>` nativo (`showModal`), que torna
  inerte tudo fora de si, conteúdo portalizado para o `body` ficaria
  inacessível — sem Portal, o painel permanece descendente do `<dialog>` que o
  envolve. _(origem: spec 026-categorias-on-demand)_

### ADR-091 — "Nova categoria" e edição inline reaproveitam o `CategoriaFormDialog` existente
- **Contexto:** era preciso decidir entre um formulário de categoria
  simplificado embutido no popover de seleção ou reabrir o `Dialog` já usado na
  tela de Categorias (spec 002).
- **Decisão:** reaproveitado o `CategoriaFormDialog` existente, aberto por
  cima do popover; em modo de criação, ele recebe o tipo esperado do contexto
  como valor inicial (editável) do campo Tipo. O componente passou a gerar seus
  ids de campo via `useId()` em vez de ids fixos, já que agora pode ser
  montado simultaneamente com outros formulários que também têm campos "Nome"
  na mesma página.
- **Motivo:** evita duplicar validação (zod), mensagens de erro (nome
  duplicado) e estilo visual — o componente já existente cobria exatamente o
  caso de uso; o ajuste de ids evita colisão de `id`/`htmlFor` ao ser aninhado
  dentro de outro formulário.
- **Consequências:** o `CategoriaFormDialog` ganhou um prop opcional novo
  (tipo inicial) e um prop opcional `onSaved`, usado pelo seletor de categoria
  para selecionar automaticamente a categoria recém-criada ou limpar a seleção
  quando a categoria editada muda de tipo; seu contrato de edição não muda.
  _(origem: spec 026-categorias-on-demand)_

### ADR-092 — Cenários do Simulador passam a ser persistidos, revertendo parcialmente ADR-017/ADR-039
- **Contexto:** ADR-017 e ADR-039 decidiram que qualquer "cenário"/"simulação" no
  produto é efêmero, sem tabela própria, por falta de caso de uso comprovado de
  "consultar depois".
- **Decisão:** só para o novo módulo Simulador, cenários passam a ser persistidos
  (tabelas `simulador_cenarios`/`simulador_alteracoes`), até 10 por usuário —
  ADR-017/ADR-039 continuam valendo, inalteradas, para os dois mecanismos que as
  motivaram (cenário de renda da materialização, Simulação de Compras).
- **Motivo:** decisão explícita do usuário — o objetivo do Simulador é comparar até
  10 cenários lado a lado ao longo do tempo, o que só é possível salvando cada um.
- **Consequências:** primeira feature do produto com esse tipo de persistência de
  "hipótese salva"; os outros dois mecanismos efêmeros não foram tocados por esta
  spec. _(origem: spec 025-simulador-cenarios)_

### ADR-093 — Motor de cálculo do Simulador 100% em memória, nunca grava `transactions`/`dividas` reais
- **Contexto:** o horizonte de 10 anos (120 meses) é muito maior que qualquer parte
  do sistema hoje (Dashboard fixo em 12 meses, ADR-071; materialização real limita
  1-12 meses por chamada).
- **Decisão:** o Simulador lê os dados reais (dívidas/regras/rendas ativas) mas
  nunca escreve neles nem em `transactions` — o resultado existe só na resposta da
  requisição, recalculado a cada chamada.
- **Motivo:** decisão explícita do usuário — evita misturar dado hipotético de
  longo prazo com o histórico/projeção real, e evita lógica de limpeza de 120
  meses × 10 cenários de transações fantasma.
- **Consequências:** o motor de cálculo do Simulador duplica parte da lógica de
  `buscarResumoMensal`/`materializar-projecao.ts`, sem reaproveitar código
  diretamente — risco de divergência entre as duas implementações, mesmo trade-off
  já aceito no ADR-057. _(origem: spec 025-simulador-cenarios)_

### ADR-094 — Cenário nasce da situação real atual, não do zero
- **Contexto:** era preciso decidir se cada cenário é construído do zero pelo
  usuário ou herda automaticamente dívidas/contas/rendas já cadastradas.
- **Decisão:** todo cenário parte da situação real ativa (dívidas,
  `recurring_rules`, `income_sources`) como baseline; o usuário só cadastra as
  alterações (deltas) sobre essa base.
- **Motivo:** decisão explícita do usuário — evita duplicar manualmente todas as
  contas e rendas reais em cada um dos 10 cenários só para testar uma hipótese
  pontual.
- **Consequências:** a baseline de um cenário muda automaticamente se o usuário
  editar seus dados reais depois — o cenário sempre reflete a situação real mais
  atual no momento em que é aberto. _(origem: spec 025-simulador-cenarios)_

### ADR-095 — Contas/rendas variáveis entram no Simulador com a média atual congelada
- **Contexto:** `recurring_rules`/`income_sources` do tipo variável são estimadas
  pela média das últimas transações reais (RF03); projetar essa média por 10 anos
  exigiria prever sua evolução, sem dado real para embasar a previsão.
- **Decisão:** o valor médio atual de cada item variável é calculado uma única vez
  (mesma fórmula do RF03) e usado como valor constante em todos os meses do
  horizonte do Simulador.
- **Motivo:** decisão explícita do usuário — evita estender a lógica de estimativa
  por média para um horizonte muito além do que ela foi desenhada para cobrir.
- **Consequências:** em horizontes longos, itens variáveis provavelmente divergem
  da realidade — aceito como limitação conhecida do Simulador, sem indicador de
  incerteza na UI. _(origem: spec 025-simulador-cenarios)_

### ADR-096 — Quitação hipotética simplificada, sem recalcular parcelas uniformes
- **Contexto:** a quitação antecipada real (spec 023, ADR-081) recalcula parcelas
  restantes de forma uniforme entre duas estratégias; reaproveitar essa fórmula no
  cenário exigiria também simular um valor de abatimento.
- **Decisão:** no cenário, "quitar" uma dívida real significa apenas zerar suas
  parcelas futuras a partir do mês escolhido — sem simular abatimento nem
  recalcular parcelas uniformes.
- **Motivo:** decisão explícita do usuário — o objetivo é responder "quanto sobra
  se essa dívida deixar de pesar a partir de tal mês", não simular o mecanismo
  financeiro exato da quitação antecipada real.
- **Consequências:** o valor "economizado" no cenário é sempre a parcela cheia
  eliminada, simplificação aceita. _(origem: spec 025-simulador-cenarios)_

### ADR-097 — Item genérico do Simulador sempre em valor líquido direto, sem cálculo de imposto
- **Contexto:** uma receita hipotética genérica poderia ser tratada como nota
  fiscal (bruto + `pj_tax_config`) ou como valor já líquido (padrão outro/clt,
  ADR-052).
- **Decisão:** todo item genérico de receita no Simulador é sempre informado em
  valor líquido direto pelo usuário — nunca passa por `pj_tax_config`.
- **Motivo:** decisão explícita do usuário — mantém o item genérico simples e
  evita acoplar o Simulador à vigência tributária corrente para hipóteses já
  imprecisas no longo prazo.
- **Consequências:** simular uma nova nota fiscal PJ especificamente (com cálculo
  de Simples/INSS) não é possível via item genérico. _(origem: spec
  025-simulador-cenarios)_

### ADR-098 — Limite de 10 cenários com bloqueio na criação do 11º
- **Contexto:** era preciso decidir o comportamento ao atingir o limite: bloquear
  ou substituir automaticamente o cenário mais antigo.
- **Decisão:** a criação de um 11º cenário é recusada, com mensagem explicando o
  limite — o usuário precisa excluir algum cenário existente antes.
- **Motivo:** decisão explícita do usuário — evita perder silenciosamente um
  cenário antigo que ainda podia ser relevante.
- **Consequências:** a UI de criação checa a contagem atual e desabilita/explica a
  ação quando o limite é atingido. _(origem: spec 025-simulador-cenarios)_

### ADR-099 — Edição de cenário substitui a lista completa de alterações, sem CRUD granular por item
- **Contexto:** era preciso decidir entre endpoints de CRUD individual por
  alteração ou um único `PATCH` que recebe a lista completa desejada.
- **Decisão:** `PATCH /api/simulador/cenarios/[id]` recebe a lista completa de
  alterações e substitui o conjunto anterior inteiro.
- **Motivo:** volume baixo por cenário — múltiplos endpoints granulares seriam
  complexidade não justificada frente a um único `PATCH`.
- **Consequências:** o client sempre reenvia a lista completa de alterações a cada
  edição, aceitável dado o volume baixo. _(origem: spec 025-simulador-cenarios)_

### ADR-100 — Sem função RPC no Simulador — nenhuma escrita exige atomicidade multi-tabela
- **Contexto:** outras features do domínio de dívidas (specs 013/023) precisaram
  de função RPC porque a escrita precisava sincronizar a tabela de domínio com
  `transactions` reais numa única transação de banco.
- **Decisão:** CRUD de cenário/alterações usa o client Supabase normal, sem
  função RPC — a exclusão de um cenário usa `on delete cascade` para remover
  suas alterações.
- **Motivo:** o Simulador nunca escreve em `transactions`/`dividas` reais
  (ADR-093) — não há necessidade de atomicidade entre tabelas de domínios
  diferentes, só entre `simulador_cenarios` e `simulador_alteracoes`, já coberta
  pelo `cascade`.
- **Consequências:** nenhuma função nova precisou ser criada no Supabase para
  esta spec, diferente das specs 013/023. _(origem: spec 025-simulador-cenarios)_

### ADR-101 — Quarto tipo de alteração "informar_renda" afeta a baseline (real e cenário), não é um delta
- **Contexto:** o motor do Simulador (ADR-093) estima contas/rendas variáveis pela
  média histórica congelada (ADR-095); quando uma fonte de renda variável não tem
  nenhuma transação confirmada ainda, essa média não existe e a fonte entrava com
  valor zero na baseline, sem nenhum aviso — descoberto quando um usuário relatou
  saldo negativo porque sua renda mensal "não era importada" no Simulador.
- **Decisão:** novo tipo de alteração `informar_renda`, que referencia uma fonte de
  renda real ativa e informa um valor manualmente, seguindo a mesma regra
  bruto/líquido de `income_sources` (bruto + cálculo via `pj_tax_config` vigente
  para `tipo = nota_fiscal`; líquido direto para os demais tipos). Diferente dos
  outros três tipos de alteração (deltas que só valem dentro do cenário), esta
  soma diretamente na baseline usada tanto para `saldo_real` quanto para
  `saldo_cenario` — corrige uma lacuna de dado real, não propõe uma hipótese.
- **Motivo:** decisão explícita do usuário, feita reativamente a um bug reportado
  em produção — sem essa opção, uma fonte de renda variável sem histórico
  confirmado ficava permanentemente invisível ao Simulador, sem qualquer forma de
  contorno pelo usuário.
- **Consequências:** o Simulador ganha uma alteração que não é puramente
  hipotética, uma exceção ao modelo "cenário = real + deltas" do restante da
  spec — documentada explicitamente para não confundir extensões futuras; RF13
  (validação de referência ativa/do usuário) precisou de um equivalente para
  `fonte_id`, análogo ao já existente para `divida_id`. _(origem: bugfix pós-spec
  025-simulador-cenarios, sem spec de feature própria)_

### ADR-102 — Avisos de dado ausente no Simulador, em vez de descarte silencioso
- **Contexto:** o mesmo bug do ADR-101 expôs que, além de fontes de renda
  variáveis sem histórico, contas recorrentes variáveis sem histórico e meses sem
  `pj_tax_config` vigente também eram descartados em silêncio pelo motor do
  Simulador — o usuário via um número errado sem nenhuma pista do motivo.
- **Decisão:** `calcularProjecaoCenario` passa a retornar um array `avisos:
  string[]` (mesmo conceito de `avisos` já usado pela materialização real,
  ADR-019), populado sempre que um item variável sem histórico, ou um mês sem
  vigência tributária, é excluído do cálculo. A UI exibe os avisos como banner
  persistente + toast ao carregar o cenário.
- **Motivo:** decisão explícita do usuário — mesmo princípio de transparência já
  aplicado à materialização real (ADR-019): falha parcial visível é preferível a
  um número incompleto sem explicação.
- **Consequências:** `ProjecaoCenarioResultado` ganha o campo `avisos`, propagado
  por toda a cadeia (Route Handlers, hook, página). _(origem: bugfix pós-spec
  025-simulador-cenarios, sem spec de feature própria)_

### ADR-103 — Prévia da projeção via endpoint dedicado, desacoplada da persistência do cenário
- **Contexto:** a página de detalhe só recalculava a projeção a partir das
  alterações já salvas (`GET /api/simulador/cenarios/[id]`) — adicionar ou
  remover uma alteração no formulário não refletia nos gráficos até o usuário
  clicar em "Salvar cenário", contrariando a expectativa de um simulador
  interativo (reportado como "o gráfico não muda conforme eu altero").
- **Decisão:** novo endpoint `POST /api/simulador/projecao`, que recebe uma lista
  de alterações e um horizonte diretamente no corpo da requisição (sem depender
  de um cenário persistido) e retorna a mesma projeção calculada por
  `calcularProjecaoCenario`. A página de detalhe passa a usar esse endpoint para
  os gráficos e avisos, alimentado pelo estado local do formulário — "Salvar
  cenário" continua existindo só para persistir as alterações para depois.
- **Motivo:** decisão explícita do usuário — o valor central de um simulador é
  feedback imediato; exigir salvar antes de ver o impacto de uma hipótese
  contraria o próprio objetivo da feature (HU01 desta spec).
- **Consequências:** primeiro endpoint `POST` do projeto que não persiste nada
  (calcula e responde) — uma exceção deliberada à convenção geral "Route Handler
  de escrita chama uma `lib/actions/`" (skill `arquitetura`); `GET
  /api/simulador/cenarios/[id]` continua calculando e retornando sua própria
  projeção também, agora redundante com o preview para o caso salvo, mas mantido
  por simplicidade (sem consumidor próprio no momento além da carga inicial de
  alterações). _(origem: bugfix pós-spec 025-simulador-cenarios, sem spec de
  feature própria)_

### ADR-104 — "Arquivado" derivado de `ativo`/`quitada`, sem coluna nova
- **Contexto:** regras, fontes e dívidas inativas (ADR-009/ADR-038) e dívidas
  quitadas (ADR-037) se acumulavam nas telas principais.
- **Decisão:** telas `/regras`, `/fontes-renda` e `/dividas` listam só ativos
  (dívidas: ativas e não quitadas); tudo o mais aparece na tela `/arquivo`, com
  reativação pelo mesmo switch. Filtro no client sobre o cache já existente,
  sem parâmetro novo nos endpoints nem coluna `arquivado`.
- **Motivo:** decisão do usuário — evita `ALTER TABLE` e uma segunda fonte de
  verdade sobre "está em uso".
- **Consequências:** não há como manter um registro inativo visível na tela
  original. _(origem: spec 028-arquivo-inativos)_

### ADR-105 — Ranking por conta individual calculado em `buscarResumoMensal`
- **Contexto:** o dashboard só agregava despesa por categoria.
- **Decisão:** `SaldoMensal` ganha `despesas_por_conta` (regra ou dívida de
  origem; sem origem, nomeada pela categoria), na mesma passada em memória —
  mesmo padrão da ADR-076.
- **Motivo:** as linhas já estão carregadas; endpoint novo duplicaria a leitura.
- **Consequências:** `SaldoMensal` cresce mais um campo (aceito, ADR-029).
  _(origem: spec 029-dashboard-contas-categorias)_

### ADR-106 — Pizza por categoria com teto de 6 fatias e paleta categórica validada
- **Contexto:** o usuário pediu pizza; a `PALETA` de tokens de UI reprova nos
  checks de lightness/separação de cor para série categórica.
- **Decisão:** donut com no máximo 6 fatias (menores viram "Outras") e constante
  própria de 6 cores derivadas de `accent`/`gold`/`warn`, validada (CVD ΔE ≥ 8).
- **Motivo:** teto evita ciclar cores; tokens de UI não foram desenhados para
  categorias.
- **Consequências:** dois conjuntos de cores no dashboard até a composição
  empilhada antiga migrar. _(origem: spec 029-dashboard-contas-categorias)_

### ADR-107 — Estratégia de dívidas simulada no client, três ordens fixas, sem juros
- **Contexto:** dívidas não têm juros (ADR-035), então "avalanche" não se aplica
  e o total pago é igual em qualquer ordem.
- **Decisão:** função pura no client sobre `GET /api/dividas` (precedente
  ADR-084) compara menor saldo, maior parcela e menos parcelas restantes com um
  aporte extra mensal; a parcela de dívida quitada rola para o aporte (só quando
  há aporte); recomendação pelo caixa liberado acumulado, empate → bola de neve.
- **Motivo:** decisão do usuário; todos os dados já chegam no payload de dívidas.
  Alternativa descartada: coluna de juros (schema + cadastro).
- **Consequências:** métrica de recomendação é heurística; a tela mostra os
  meses por dívida para o usuário decidir diferente. _(origem: spec
  030-estrategia-pagamento-dividas)_

### ADR-108 — Gasto diário derivado da receita do ciclo, ciclo delimitado por `dia_recebimento`
- **Contexto:** o app não guarda saldo bancário nem gasto avulso; o usuário vive
  por ciclo de salário.
- **Decisão:** `GET /api/dashboard/dia-a-dia` calcula, para o ciclo atual e o
  próximo, receita líquida − contas com `data` no ciclo (pagas ou projetadas),
  sobre os dias restantes (atual) ou totais (próximo). O ciclo vai de um dia de
  recebimento das fontes ativas ao seguinte.
- **Motivo:** decisão do usuário — zero input e coerente com a projeção; saldo
  manual exigiria tabela nova; reserva acumulada diverge do saldo real.
- **Consequências:** é orçamento planejado, não saldo — gastos do dia a dia não
  registrados não reduzem o número. _(origem: spec 031-gasto-diario-ate-salario)_

### ADR-109 — Feature flags por env var `NEXT_PUBLIC_FEATURE_*`, bloqueadas no proxy
- **Contexto:** o usuário quer esconder features sem apagar código; esconder só o
  link deixaria páginas/APIs acessíveis por URL.
- **Decisão:** uma variável por feature (Dia a dia, Compras, Simulador,
  Auditoria), ligada só com `true`; registro central em `src/lib/features.ts`
  consumido pelo menu e por `src/proxy.ts`, que responde 404 a páginas e APIs de
  features desligadas.
- **Motivo:** explícito no `.env` e bloqueio server-side num único ponto.
  Descartadas: lista única numa variável, `notFound()` por página, tabela de
  configuração no banco.
- **Consequências:** mudar flag exige rebuild/redeploy; o valor fica no bundle
  client (não é segredo). _(origem: spec 032-enxugar-menus-subtipos-dividas)_

### ADR-110 — Subtipo de categoria como coluna de texto com CHECK e lista fixa no código
- **Contexto:** subtipos estáticos por tipo, para agrupamento e análises futuras.
- **Decisão:** `categories.subtipo` obrigatório com CHECK de coerência com
  `tipo`; lista única em `categoria.schema.ts` reaproveitada por zod e UI.
- **Motivo:** lista fixa não justifica tabela nem CRUD. Descartadas: tabela
  `subtipos`, enum Postgres, tags livres.
- **Consequências:** novo subtipo exige alterar código + CHECK. _(origem: spec
  032-enxugar-menus-subtipos-dividas)_

### ADR-111 — Categorias existentes migradas para o subtipo "Outros"
- **Contexto:** subtipo obrigatório e categorias legadas sem valor.
- **Decisão:** todas receberam `outros`; o usuário reclassifica editando.
- **Motivo:** NOT NULL desde o início. Descartadas: coluna nullable com "sem
  subtipo"; inferência por nome.
- **Consequências:** até a reclassificação, agrupamentos por subtipo concentram
  tudo em "Outros". _(origem: spec 032-enxugar-menus-subtipos-dividas)_

### ADR-112 — Subtipo da dívida derivado da categoria
- **Contexto:** dívida já exige categoria, que passou a ter subtipo obrigatório.
- **Decisão:** sem coluna nova em `dividas`; o formulário exibe o subtipo da
  categoria escolhida.
- **Motivo:** evita duas fontes de verdade. Descartadas: subtipo próprio na
  dívida; filtrar o seletor para subtipo "Dívida".
- **Consequências:** mudar o subtipo de uma dívida = trocar a categoria (ou o
  subtipo dela). _(origem: spec 032-enxugar-menus-subtipos-dividas)_

### ADR-113 — `parcelas_pagas_ajuste` reverte parcialmente o ADR-037
- **Contexto:** pagas derivadas só de transações confirmadas impediam registrar
  dívidas já em andamento ou renegociadas.
- **Decisão:** parcelas pagas = transações confirmadas + `dividas.parcelas_pagas_ajuste`
  (persistido, sem gerar transações).
- **Motivo:** não inventa pagamentos em meses passados. Descartada: criar
  transações pagas retroativas.
- **Consequências:** montante quitado inclui valores fora de `transactions`;
  pagas nunca fica abaixo das confirmadas. _(origem: spec
  032-enxugar-menus-subtipos-dividas)_

### ADR-114 — RPC `fn_editar_parcelas_divida` para recálculo atômico das parcelas
- **Contexto:** editar pagas/total precisa atualizar a dívida e apagar/gerar
  transações juntas.
- **Decisão:** função PL/pgSQL dedicada (padrão ADR-057/ADR-080): grava ajuste,
  total e demais campos, apaga parcelas futuras não pagas e gera as restantes até
  o horizonte materializado; regrava `data_inicio` para a janela continuar
  representando o cronograma completo.
- **Motivo:** atomicidade real. Descartadas: estender `fn_upsert_divida`;
  chamadas sequenciais no Route Handler; não recalcular.
- **Consequências:** `data_inicio` deixa de ser a data original após uma edição
  de parcelas. _(origem: spec 032-enxugar-menus-subtipos-dividas)_

### ADR-115 — Remoção da estratégia de pagamento de dívidas, revertendo ADR-107
- **Contexto:** feature sem uso.
- **Decisão:** página `/dividas/estrategia` e `lib/estrategia-dividas.ts`
  apagadas, sem flag.
- **Motivo:** código isolado, sem tabela/API. Descartado: mantê-la sob feature
  flag.
- **Consequências:** spec 030 passa a ser histórica. _(origem: spec
  032-enxugar-menus-subtipos-dividas)_

### ADR-116 — Endpoint consolidado `GET /api/dashboard/resumo`
- **Contexto:** o dashboard essencial precisa de 25 meses (12 passados, atual,
  12 futuros) em recortes realizado/previsto; `/api/projecao` limitava 12 meses
  a partir do atual.
- **Decisão:** novo endpoint de leitura com uma query paginada de
  `transactions` no intervalo e agregação em memória (princípio do ADR-029).
- **Motivo:** contrato enxuto e uma requisição. Descartadas: estender
  `/api/projecao`; várias chamadas do client.
- **Consequências:** o GET de `/api/projecao` foi removido; `buscarResumoMensal`
  segue só para a simulação de Compras. _(origem: spec 033-dashboard-essencial)_

### ADR-117 — Sobra do dashboard considera todas as receitas e todas as despesas
- **Contexto:** a issue citava "(dívidas + contas recorrentes) − pagamento".
- **Decisão:** receita = todas as receitas (`valor_liquido ?? valor`); despesa =
  todas as despesas, inclusive avulsas.
- **Motivo:** reflete o dinheiro que de fato sobra. Descartadas: só receitas de
  subtipo Pagamento; só dívidas + recorrentes.
- **Consequências:** sobra = receita − despesa, separada em realizado e previsto.
  _(origem: spec 033-dashboard-essencial)_

### ADR-118 — Histórico e trecho passado do dashboard usam só o realizado
- **Contexto:** meses passados podem ter projeções nunca confirmadas.
- **Decisão:** meses anteriores consideram apenas `pago = true`; mês sem
  confirmações aparece como "sem registros".
- **Motivo:** histórico mostra o que aconteceu. Descartado: incluir previstos
  não pagos do passado.
- **Consequências:** projeções esquecidas no passado não aparecem — limpar em
  Gerenciar projeções. _(origem: spec 033-dashboard-essencial)_

### ADR-119 — Dashboard antigo removido, `configuracao_reserva` mantida no banco
- **Contexto:** a maior parte do dashboard anterior deixou de ser exibida.
- **Decisão:** apagados componentes, hooks, `GET /api/dashboard/fluxo-caixa` e
  `/api/configuracao-reserva` (API/hook/action/schema); tabela e dados de
  `configuracao_reserva` preservados para o futuro módulo Investimentos.
- **Motivo:** evitar código morto. Descartado: manter código sem uso.
- **Consequências:** reverte, no dashboard, ADR-046/047/050/064/076/077/079.
  _(origem: spec 033-dashboard-essencial)_

### ADR-120 — Montante quitado inclui o ajuste de parcelas e não entra na sobra
- **Contexto:** a spec 032 permite parcelas pagas fora do app, sem transações.
- **Decisão:** painel de dívidas usa parcelas pagas com ajuste; histórico e sobra
  usam só `transactions`.
- **Motivo:** painel mostra o estado da dívida; histórico mostra o caixa real.
  Descartado: somar o ajuste ao histórico.
- **Consequências:** montante quitado pode superar a soma das despesas de dívida
  do histórico. _(origem: spec 033-dashboard-essencial)_

### ADR-121 — Remoção da configuração tributária, revertendo ADR-010/013/014/016/018 e RF04/RF05
- **Contexto:** o valor líquido calculado por percentuais de INSS/Simples e
  pró-labore divergia sempre do valor real.
- **Decisão:** página, API, cálculo (`calcularReceitaLiquida`) e menu da
  configuração tributária apagados; impostos passam a ser contas recorrentes de
  despesa com subtipo "Impostos", confirmadas com o valor real todo mês.
- **Motivo:** valores reais em vez de fórmula aproximada. Descartadas: corrigir a
  fórmula; esconder sob feature flag.
- **Consequências:** o usuário lança impostos mensalmente; percentuais históricos
  ficam só no banco. _(origem: spec 034-impostos-como-despesa)_

### ADR-122 — Receita PJ com valor único (total da nota) e `valor_liquido = null` nas transações novas
- **Contexto:** todos os leitores de receita usam `valor_liquido ?? valor`.
- **Decisão:** materialização, confirmação, edição em massa, cenário e Simulador
  gravam/usam só o total para `nota_fiscal`; `income_sources.valor_bruto` passa a
  significar "total da nota" (só o rótulo muda). MEI/CLT/Outros inalterados.
- **Motivo:** nenhum leitor precisa mudar. Descartadas: gravar `valor_liquido =
  valor`; nova coluna em `income_sources`.
- **Consequências:** `fn_editar_receita_em_massa` deixa de ler `pj_tax_config`
  (erro GA002 removido). _(origem: spec 034-impostos-como-despesa)_

### ADR-123 — Histórico preservado; só receitas PJ não pagas migram para o total
- **Contexto:** receitas confirmadas guardavam líquido calculado e impostos do
  passado não existem como despesa.
- **Decisão:** migração única anulou `valor_liquido` apenas das receitas PJ com
  `pago = false`; confirmadas intactas.
- **Motivo:** a sobra dos meses passados não muda. Descartadas: converter o
  passado criando despesas de imposto; recalcular tudo pelo bruto.
- **Consequências:** meses anteriores seguem no modelo antigo; a partir da
  migração, modelo novo. _(origem: spec 034-impostos-como-despesa)_

### ADR-124 — `valor_estimado` em contas recorrentes variáveis, revertendo parcialmente ADR-019
- **Contexto:** conta variável nova (ex.: imposto) sem histórico era pulada na
  projeção.
- **Decisão:** campo opcional usado enquanto não há transação confirmada — na
  materialização, no Simulador e no catch-up de `fn_upsert_recurring_rule`
  (que passou a materializar variáveis sem histórico com estimado); depois vale a
  média.
- **Motivo:** projeção completa desde o primeiro dia. Descartadas: manter o pulo
  com aviso; cadastrar imposto como conta fixa.
- **Consequências:** vale para toda conta variável, não só impostos. _(origem:
  spec 034-impostos-como-despesa)_

### ADR-125 — Tabela e colunas tributárias mantidas no banco, sem DROP
- **Contexto:** PRD proíbe migração destrutiva sem pedido explícito; MEI/CLT/Outros
  ainda usam `valor_liquido`.
- **Decisão:** o código não lê nem grava mais `pj_tax_config`; nada foi apagado.
- **Motivo:** reversível e seguro. Descartado: DROP imediato.
- **Consequências:** tabela órfã até uma limpeza futura. _(origem: spec
  034-impostos-como-despesa)_

### ADR-126 — Casa é uma visão filtrada por subtipo, sem tabela própria
- **Contexto:** a issue #3 pede agrupar e simplificar a visualização das contas da
  casa.
- **Decisão:** `/casa` lê regras, transações e dívidas existentes filtrando por
  `categories.subtipo = 'casa'` (`GET /api/casa`).
- **Motivo:** uma única fonte de verdade. Descartado: entidade "conta da casa"
  própria (duplicaria dados e projeção).
- **Consequências:** mudar o subtipo de uma categoria move seus itens para dentro ou
  fora da Casa. _(origem: spec 036-modulo-casa)_

### ADR-127 — Validação de subtipo da categoria no servidor via `?subtipo=`
- **Contexto:** os endpoints de regra e de avulsa aceitam qualquer categoria de
  despesa; telas como a Casa restringem a categoria.
- **Decisão:** `POST/PATCH /api/regras` e `/api/transacoes/avulsas` aceitam
  `?subtipo=` opcional e respondem 422 se a categoria não for de despesa do usuário
  com esse subtipo.
- **Motivo:** não confiar só no filtro do client. Descartado: validar só no
  formulário.
- **Consequências:** sem o parâmetro, o comportamento não muda. _(origem: spec
  036-modulo-casa)_

### ADR-128 — Despesa avulsa como recurso próprio `/api/transacoes/avulsas`
- **Contexto:** não existia criação manual de transação; `PATCH
  /api/transacoes/[id]` já significa "marcar como paga".
- **Decisão:** rotas próprias para criar/editar/excluir avulsa (`origem = manual`,
  sem regra, dívida nem fonte); edição/exclusão só enquanto `pago = false`. O
  `POST` aceita `pago` para o aporte avulso.
- **Motivo:** não sobrecarregar o contrato de "marcar como paga". Descartados:
  estender o `PATCH` existente; bloquear sempre a exclusão.
- **Consequências:** avulsas pagas ficam imutáveis, preservando o histórico do
  dashboard. _(origem: spec 036-modulo-casa)_

### ADR-129 — `transactions.descricao` opcional
- **Contexto:** avulsas não têm regra nem dívida para dar nome.
- **Decisão:** coluna `descricao text null` (≤ 120 caracteres), exibida em
  Transações e na Casa.
- **Motivo:** identificar a avulsa sem criar uma categoria por item. Descartado:
  identificar só por categoria e data.
- **Consequências:** transações antigas ficam com `descricao = null`. _(origem: spec
  036-modulo-casa)_

### ADR-130 — Aporte é despesa paga de subtipo `investimento`
- **Contexto:** o guardado precisa de uma origem; o usuário quer que o aporte saia do
  caixa como despesa.
- **Decisão:** novo subtipo de despesa `investimento`; toda despesa paga com ele é
  aporte (avulsa, regra recorrente ou lançada em Transações).
- **Motivo:** uma única fonte de verdade e aportes recorrentes via Contas
  Recorrentes. Descartados: tabela própria de aportes sem transação; marcação só
  para aportes feitos pela tela.
- **Consequências:** aportes reduzem a sobra do dashboard (spec 033). _(origem: spec
  037-modulo-investimentos)_

### ADR-131 — Resgate é ajuste sem transação, em `resgates_investimento`
- **Contexto:** resgates precisam reduzir o guardado.
- **Decisão:** tabela própria (data, valor, descrição), com RLS; não cria receita.
- **Motivo:** não infla receitas nem a sobra. Descartado: receita de subtipo
  "resgate".
- **Consequências:** dinheiro resgatado não aparece como entrada no dashboard.
  _(origem: spec 037-modulo-investimentos)_

### ADR-132 — Saldo inicial como valor de configuração
- **Contexto:** o usuário já tem dinheiro guardado antes de usar o app.
- **Decisão:** `configuracao_reserva.saldo_inicial`, sem transação.
- **Motivo:** não distorcer o histórico de despesas. Descartado: aporte com data
  antiga. _(origem: spec 037-modulo-investimentos)_

### ADR-133 — `essencial` em regra e dívida, gravado fora das RPCs
- **Contexto:** a reserva mínima depende de quais gastos são essenciais.
- **Decisão:** coluna `essencial` (padrão `false`) em `recurring_rules` e `dividas`,
  opcional nos inputs (ausente = não altera), gravada por `update` logo após
  `fn_upsert_recurring_rule`/`fn_upsert_divida`/`fn_editar_parcelas_divida`.
- **Motivo:** granularidade por conta, sem alterar as RPCs (marcação sem efeito na
  materialização). Descartados: na categoria; só em regras.
- **Consequências:** despesas avulsas nunca entram na reserva. _(origem: spec
  037-modulo-investimentos)_

### ADR-134 — Reserva = soma real das despesas essenciais dos 6 meses seguintes
- **Contexto:** "6 meses de despesas essenciais" admite média ou soma.
- **Decisão:** Σ das despesas essenciais previstas (pagas ou não) com
  `mes_referencia` nos 6 meses seguintes ao atual; avisa meses sem projeção.
- **Motivo:** reflete dívidas que terminam no período. Descartados: média de 12
  meses × 6; média histórica paga. _(origem: spec 037-modulo-investimentos)_

### ADR-135 — Verba informativa; sobra do ciclo exclui avulsas e aportes
- **Contexto:** a verba representa os gastos do dia a dia; aportes são o que se
  guarda.
- **Decisão:** sobra para guardar = receita do ciclo − (regras + dívidas, exceto
  subtipo Investimento) − verba; sem acompanhar gasto real.
- **Motivo:** evita contar avulsas duas vezes e descontar o próprio aporte.
  Descartados: verba − gasto real; incluir todas as despesas.
- **Consequências:** gastos avulsos acima da verba não aparecem nesta página.
  _(origem: spec 037-modulo-investimentos)_

### ADR-136 — Ciclo por dia configurável em `configuracao_reserva`, substituindo o Dia a Dia
- **Contexto:** o Dia a Dia (spec 031) usava o dia do salário e não persistia nada.
- **Decisão:** `verba_mensal`, `dia_inicio_ciclo`, `saldo_inicial` e `meta_valor` em
  `configuracao_reserva`; página, API, hook, cálculo e flag do Dia a Dia removidos.
- **Motivo:** uma página só para planejar quanto guardar, reaproveitando a tabela
  preservada pela spec 033. Descartados: manter o Dia a Dia atrás da flag; tabela
  nova.
- **Consequências:** `meta_percentual` fica sem uso; revisa ADR-042 e a spec 031.
  _(origem: spec 037-modulo-investimentos)_

### ADR-137 — Tokens do Design System v1.0 substituem os da spec 011, com modo escuro
- **Contexto:** a spec 011 trouxe tokens só de modo claro; o DS v1.0 tem escalas,
  papéis semânticos e modo escuro com contraste anotado.
- **Decisão:** `design-system/tokens/globals.css` vira `src/app/globals.css`; componentes
  usam só papéis semânticos (`--surface-*`, `--text-*`, `--action*`, status).
- **Motivo:** fonte única alinhada ao DS. Descartados: aliases dos nomes da spec 011;
  mapear só as cores.
- **Consequências:** revisa ADR-048 (modo escuro entra no escopo) e ADR-049. _(origem: spec 038-design-system-experiencia-mobile)_

### ADR-138 — Tema por dispositivo, seguindo o sistema por padrão
- **Decisão:** preferência Sistema/Claro/Escuro no `localStorage`; script inline no
  `<head>` grava o tema efetivo em `<html data-theme>` antes da pintura.
- **Motivo:** sem migration e sem flash. Descartados: preferência na conta; só sistema.
- **Consequências:** a escolha não acompanha o usuário entre dispositivos. _(origem: spec 038-design-system-experiencia-mobile)_

### ADR-139 — Início em agenda do mês (variação B), substituindo o dashboard da spec 033
- **Decisão:** o Início mostra faixa de meses, destaque da sobra e lançamentos agrupados
  por dia; o conteúdo analítico do dashboard antigo vai para a tela Análise.
- **Motivo:** escolha do usuário entre as três variações do protótipo. Descartadas: A
  (hero + cards), C (alertas).
- **Consequências:** revisa ADR-119. _(origem: spec 038-design-system-experiencia-mobile)_

### ADR-140 — Desfazer por commit adiado no client
- **Decisão:** ações reversíveis (confirmar, quitar, salvar despesa/aporte, gerar
  projeção, excluir, pausar) aplicam-se de forma otimista e só são enviadas após 5 s;
  "Desfazer" cancela o envio; nova ação, troca de rota ou saída do app enviam na hora
  (`keepalive`).
- **Motivo:** cobre todas as ações sem endpoint, RPC ou migration. Descartados: operação
  inversa no servidor (snapshot da quitação); híbrido.
- **Consequências:** o app morto sem `pagehide` pode perder a ação; o resultado do
  servidor (ex.: contagem da projeção) só aparece após o prazo. _(origem: spec 038-design-system-experiencia-mobile)_

### ADR-141 — Tela Análise acessível pelo "Mais"
- **Decisão:** `/analise` reúne sobra mês a mês, despesas por categoria em barras,
  histórico em lista e insights (sobra acumulada, mês mais apertado, alívio de dívidas,
  variação de gastos), calculados em memória sobre `GET /api/dashboard/resumo` e
  `GET /api/dividas`.
- **Motivo:** preserva a análise sem poluir o Início e sem nova query. Descartados:
  remover as análises; empilhá-las no Início.
- **Consequências:** a pizza deixa de existir (barras horizontais, teto de 6 + "Outras"
  mantido — revisa a forma do ADR-106); o ranking por conta (ADR-105) não tem endpoint e
  foi substituído por "Maiores despesas" por categoria. _(origem: spec 038-design-system-experiencia-mobile)_

### ADR-142 — Sheets substituem diálogos e tabelas
- **Decisão:** detalhe e confirmação em bottom sheet; formulários em sheet de tela cheia;
  listas em linhas do DS; exclusão confirma dentro do sheet, nunca `window.confirm`.
- **Motivo:** alcance do polegar e leitura sem rolagem lateral. Descartados: diálogos
  centrados; tabelas responsivas.
- **Consequências:** TanStack Table deixa de ser usado nas listas. _(origem: spec 038-design-system-experiencia-mobile)_

### ADR-143 — Teclado numérico próprio nos sheets de valor
- **Decisão:** confirmar, quitar e despesa/aporte usam teclado 1–9/00/0/apagar com
  entrada em centavos (aceita teclado físico no desktop); campos de texto usam o teclado
  do sistema com `interactive-widget=resizes-content`.
- **Motivo:** valor e ação sempre visíveis. Descartado: `inputmode=decimal`. _(origem: spec 038-design-system-experiencia-mobile)_

### ADR-144 — Desktop mantém sidebar e reutiliza as telas mobile
- **Decisão:** ≥980px a sidebar lista os mesmos destinos (com tema), o conteúdo fica numa
  coluna central de até 720px e os sheets viram diálogos centrados.
- **Motivo:** um único código por tela; o DS não orienta desktop. Descartado: congelar as
  telas antigas no desktop. _(origem: spec 038-design-system-experiencia-mobile)_

### ADR-145 — Regra de negócio vigente prevalece sobre o protótipo
- **Decisão:** o detalhe de fonte não decompõe impostos (ADR-121/122) e "Pode gastar por
  dia" não acompanha gasto real (ADR-135), apesar do protótipo.
- **Motivo:** a spec 038 é só de apresentação; mudar isso exige spec de regra de
  negócio. _(origem: spec 038-design-system-experiencia-mobile)_

## Questões em aberto e riscos

- **Questão:** exigência de LGPD com o cadastro público trazendo a Pâmela
  como segunda usuária real — ver Restrições → Compliance,
  `[NECESSITA CLARIFICAÇÃO]`.
- **Questão:** próximo módulo prioritário do roadmap pós-V1 —
  `[NECESSITA CLARIFICAÇÃO: ainda não decidido pelo usuário]`
- **Questão:** integração de IA para análise de gastos futuros — sem
  escopo, stack ou timing definidos; tratar como roadmap distante.
- **Risco:** materializar projeção sem controle de idempotência pode gerar
  `transactions` duplicadas se o usuário rodar a projeção mais de uma vez
  para o mesmo mês/regra → mitigação: RF02 exige checagem de duplicidade
  antes de inserir; detalhar a chave de deduplicação na spec de feature da
  projeção.
- **Risco:** sem testes automatizados, a lógica tributária (RF04/RF05) e de
  materialização (RF02/RF03) — a parte mais arriscada de errar em
  silêncio — depende de revisão manual cuidadosa a cada mudança.

- **Reconciliação:** PRD atualizado por `/sdd-enhance` em 2026-07-24 —
  ADR-003 revertida para permitir cadastro público (email/senha, verificação
  de email obrigatória, sem convite/allowlist), com a Pâmela entrando como
  segunda usuária real na V1 (conta própria, dados isolados por RLS). Ver
  matriz de auditoria na sessão que gerou esta reconciliação.
