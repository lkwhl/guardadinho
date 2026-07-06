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
- Autenticação via Supabase Auth (email/senha), RLS por `user_id`.
- Auditoria básica de alterações nas entidades principais.

**Fora do escopo (nesta fase)**
- Integração bancária automática / open finance.
- Multi-moeda.
- App mobile nativo (o PWA cobre o uso mobile).
- Notificações push.
- Cálculo automático de teto/piso de INSS (percentual é sempre informado
  manualmente pelo usuário — decisão explícita).
- Cadastro público de novos usuários (conta criada manualmente no painel do
  Supabase).
- Testes automatizados, CI/CD, Docker, staging (ver Restrições).

**Roadmap (pós-V1, ainda não priorizado)**
- Compartilhamento com uma segunda persona (Pâmela) — modelo de dados
  (conta própria vs. dados compartilhados) ainda não definido.
- Análise de gastos futuros assistida por IA.
- `[NECESSITA CLARIFICAÇÃO: próximo módulo prioritário além destes dois ainda
  não foi decidido pelo usuário]`

## Personas / Atores

| Persona | Papel | Necessidade principal |
|---------|-------|------------------------|
| Usuário (dono do produto) | Único usuário autenticado na V1 — Dev Pleno, PJ Microempresa/Simples Nacional | Planejar meses futuros: saber quanto vai sobrar e como os gastos variam |
| Pâmela (futura, fora da V1) | Persona secundária ainda não modelada | `[NECESSITA CLARIFICAÇÃO: conta própria ou dados compartilhados com o usuário principal]` |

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
- **Gráficos:** Tremor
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
Fontes de renda PJ.
- `id` uuid PK · `nome` string
- `tipo` string (`prolabore` \| `nota_fiscal` \| `outro`)
- `valor_bruto` decimal · `dia_recebimento` int · `ativo` boolean

### `pj_tax_config`
Percentuais tributários informados manualmente (sem cálculo automático de
teto/piso do INSS), versionados por vigência.
- `id` uuid PK · `vigencia_inicio` date · `vigencia_fim` date, nullable
  (nulo = vigência atual)
- `inss_percentual` decimal — aplicado sobre `income_sources` do tipo
  `prolabore`
- `simples_percentual` decimal — aplicado sobre `income_sources` do tipo
  `nota_fiscal`

### `transactions`
Fato consumado ou projetado (`pago = false` para projeções materializadas).
- `id` uuid PK · `categoria_id` FK → categories
- `recurring_rule_id` FK → recurring_rules, nullable
- `income_source_id` FK → income_sources, nullable
- `data` date · `mes_referencia` string (ex: "2026-08")
- `valor` decimal (bruto) · `valor_liquido` decimal, nullable (calculado
  quando origem é `income_sources`, cruzando com `pj_tax_config` vigente)
- `tipo` string (`receita` \| `despesa`) · `pago` boolean
- `origem` string (`manual` \| `gerado`)

## Restrições

- **Performance:** sem alvo numérico formal — uso pessoal, volume baixo.
- **Segurança:** autenticação Supabase Auth (email/senha, sem cadastro
  público); RLS por `user_id`; toda validação de entrada via zod (forms e
  Route Handlers); sem rate limiting formal (usuário único); sem CORS/CSP
  customizado.
- **Compliance:** sem exigência formal de LGPD — uso pessoal, sem outros
  usuários na V1. Reavaliar quando/se Pâmela entrar.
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

### ADR-003 — Autenticação via Supabase Auth, sem gate adicional
- **Contexto:** cogitou-se um gate simples (código em env var) em vez de
  login real, dado que há um único usuário.
- **Decisão:** manter Supabase Auth (email/senha), sem cadastro público,
  com RLS por `user_id` funcionando como desenhado originalmente.
- **Motivo:** mantém RLS funcional desde já e extensível para Pâmela no
  futuro, sem retrabalho de migrar de um gate simples para Auth depois.
- **Consequências:** exige criar o usuário manualmente no painel do
  Supabase (sem tela de cadastro).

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

## Questões em aberto e riscos

- **Questão:** modelo de dados para a persona secundária (Pâmela) —
  `[NECESSITA CLARIFICAÇÃO: conta própria com RLS isolado ou acesso
  compartilhado aos mesmos dados?]`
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
