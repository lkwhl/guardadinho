# Spec 002 — Sidebar de navegação e cadastro de categorias

> Spec de feature (Spec-Driven Development). Deriva do PRD (`.spec/prd.md`) e o
> referencia.

| Campo | Valor |
|-------|-------|
| ID | 002 |
| Slug | `sidebar-categorias` |
| Status | Concluída |
| Criada em | 2026-07-06 |
| Atualizada em | 2026-10-14 |
| Responsável | Usuário (dono do produto) |

## Objetivo

Dar ao usuário do Guardadinho um jeito de navegar entre as áreas do produto
(dashboard, transações, categorias, regras recorrentes, fontes de renda,
configuração tributária, auditoria) através de uma sidebar persistente, e
entregar o primeiro cadastro real de domínio — categorias —, que é
pré-requisito de dado para todo o resto do modelo financeiro (`.spec/prd.md`
→ ADR-002: cada conta fixa/variável tem sua própria categoria).

## Contexto

O projeto hoje só tem autenticação (spec 001) e um dashboard placeholder. O
header atual (`components/layout/header.tsx`) é provisório — existe só para
abrigar o botão de logout enquanto não havia layout de navegação definido, e
o próprio código já sinaliza que "será substituído numa spec futura". Esta é
essa spec.

As 5 tabelas do modelo de dados do PRD (`categories`, `recurring_rules`,
`income_sources`, `pj_tax_config`, `transactions`) já foram criadas
manualmente no Supabase, com RLS por `user_id` já configurado — confirmado
pelo usuário. `categories` já existe exatamente como o PRD define (`id`,
`nome`, `tipo`, `user_id`), sem colunas extras. Esta spec não cria tabelas
novas; ela consome o schema já existente e adiciona uma constraint de
unicidade (ver ADR-002).

## Escopo

**Dentro do escopo**
- Sidebar persistente com os itens: Dashboard, Transações, Categorias,
  Regras recorrentes, Fontes de renda, Configuração tributária, Auditoria.
- Comportamento responsivo da sidebar: fixa em telas largas, off-canvas
  (drawer) acionado por um botão hambúrguer em telas estreitas (PWA/mobile).
- Remoção do header provisório da spec 001; logout passa a viver na sidebar.
- Destaque visual do item de menu correspondente à rota atual.
- CRUD completo de `categories`: listar, criar, editar e excluir.
- Componentes de formulário reutilizáveis (Dialog centralizado + form via
  react-hook-form/zod) — o padrão de interação que specs futuras (regras
  recorrentes, fontes de renda, transações) devem reaproveitar.
- Constraint de unicidade de `nome` por `user_id` + `tipo` em `categories`.
- Bloqueio de exclusão de categoria em uso por `recurring_rules` ou
  `transactions`, com mensagem tratada na UI.

**Fora do escopo**
- Qualquer lógica funcional das telas de Transações, Regras recorrentes,
  Fontes de renda, Configuração tributária e Auditoria — nesta spec elas são
  apenas rota + placeholder "em construção" (mesmo padrão já usado no
  dashboard atual), sem cadastro nem leitura de dado real.
- Modelo de dados e tela de auditoria (RF09 do PRD) — fica para uma spec
  futura dedicada.
- Criação de tabelas novas — as 5 tabelas do domínio já existem no Supabase.
- Reordenar, colorir ou adicionar ícone a categorias — schema permanece
  `nome` + `tipo`, sem campos novos.
- Busca, filtros ou paginação na listagem de categorias.
- Dark mode na sidebar — herda a paleta zinc/modo claro (ADR-007 do PRD).

## Histórias de usuário

- **HU01** — Como usuário autenticado, quero navegar entre as áreas do
  Guardadinho por uma sidebar, para acessar rapidamente qualquer parte do
  produto sem depender de links soltos.
- **HU02** — Como usuário em um dispositivo móvel, quero abrir e fechar a
  navegação sob demanda, para não perder espaço de tela útil no PWA.
- **HU03** — Como usuário, quero cadastrar categorias de receita e despesa,
  para organizar minhas contas fixas/variáveis e fontes de renda por tipo
  (`.spec/prd.md` → ADR-002).
- **HU04** — Como usuário, quero editar ou excluir uma categoria existente,
  para corrigir um cadastro feito errado ou remover uma categoria que não
  uso mais.
- **HU05** — Como usuário, quero ser impedido de excluir uma categoria que
  já está em uso por uma regra recorrente ou transação, para não perder a
  associação de dados já lançados.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário (dono do produto) | Único ator — já autenticado via Supabase Auth (spec 001); navega pela sidebar e cadastra categorias |

## Requisitos Funcionais (EARS)

### Sidebar e navegação

- **RF01** (HU01) — O sistema DEVE exibir uma sidebar com os itens Dashboard,
  Transações, Categorias, Regras recorrentes, Fontes de renda, Configuração
  tributária e Auditoria, cada um levando à sua rota correspondente.
  _(ubíquo)_
- **RF02** (HU01) — QUANDO o usuário estiver em uma rota correspondente a um
  item da sidebar, o sistema DEVE destacar visualmente esse item como
  ativo. _(evento)_
- **RF03** (HU02) — ONDE a largura da tela for estreita (mobile/PWA), o
  sistema DEVE ocultar a sidebar por padrão e exibi-la como um painel
  sobreposto (drawer) ao acionar um botão de menu. _(opcional)_
- **RF04** (HU02) — QUANDO o usuário tocar fora do drawer ou selecionar um
  item de menu no modo mobile, o sistema DEVE fechar o drawer
  automaticamente. _(evento)_
- **RF05** (HU01) — QUANDO o usuário acionar o logout a partir da sidebar,
  o sistema DEVE encerrar a sessão e redirecionar para `/login`, mantendo o
  comportamento já definido em RF11 da spec 001. _(evento)_
- **RF06** (HU01) — QUANDO o usuário acessar Transações, Regras recorrentes,
  Fontes de renda, Configuração tributária ou Auditoria, o sistema DEVE
  exibir uma página com indicação de que a funcionalidade está em
  construção, sem erro. _(evento)_

### Cadastro de categorias

- **RF07** (HU03) — QUANDO o usuário acessar Categorias, o sistema DEVE
  listar todas as categorias do usuário autenticado, agrupadas por `tipo`
  (receita/despesa) e ordenadas por `nome`. _(evento)_
- **RF08** (HU03) — QUANDO o usuário abrir o formulário de nova categoria e
  enviá-lo com `nome` e `tipo` válidos, o sistema DEVE criar a categoria e
  exibi-la na listagem. _(evento)_
- **RF09** (HU03) — SE o usuário tentar salvar uma categoria com `nome`
  vazio ou sem `tipo` selecionado, ENTÃO o sistema DEVE bloquear o envio e
  destacar o campo pendente antes de qualquer chamada ao servidor.
  _(indesejado)_
- **RF10** (HU03) — SE o usuário tentar salvar uma categoria cujo `nome`
  (ignorando maiúsculas/minúsculas e espaços nas pontas) já existir para o
  mesmo `user_id` e `tipo`, ENTÃO o sistema DEVE recusar a operação e
  exibir "Já existe uma categoria com esse nome para este tipo".
  _(indesejado)_
- **RF11** (HU04) — QUANDO o usuário editar uma categoria existente e
  salvar, o sistema DEVE atualizar `nome`/`tipo` e refletir a mudança na
  listagem. _(evento)_
- **RF12** (HU04) — QUANDO o usuário confirmar a exclusão de uma categoria
  sem vínculos, o sistema DEVE removê-la e atualizar a listagem.
  _(evento)_
- **RF13** (HU05) — SE o usuário tentar excluir uma categoria referenciada
  por ao menos uma `recurring_rule` ou `transaction`, ENTÃO o sistema DEVE
  recusar a exclusão e exibir "Esta categoria está em uso e não pode ser
  excluída". _(indesejado)_

## Requisitos Não-Funcionais

- **RNF01** — Sem alvo de performance formal (p95/p99) — herda a decisão do
  PRD de uso pessoal sem SLA (`.spec/prd.md` → Restrições).
- **RNF02** — A sidebar e o formulário de categoria DEVEM ser navegáveis
  inteiramente por teclado (Tab/Enter/Esc para fechar o drawer/Sheet), com
  foco visível, consistente com RNF02 da spec 001.
- **RNF03** — A interface DEVE usar exclusivamente a paleta monocromática
  zinc em modo claro, sem suporte a modo escuro (herda ADR-007 do PRD).
- **RNF04** — Toda validação de entrada do formulário de categoria (client
  e Route Handler) DEVE usar o mesmo schema zod como única camada de
  validação (RNF02 do PRD).
- **RNF05** — Toda rota nova sob `(dashboard)` DEVE permanecer protegida
  pelo `src/proxy.ts` existente sem exigir alteração no matcher (o matcher
  atual já é um catch-all que cobre qualquer rota fora de `/login` e
  assets estáticos).

## Design técnico

A sidebar é um Client Component que recebe a rota atual via
`usePathname()` para destacar o item ativo (RF02) e renderiza os 7 itens de
navegação com ícone (`lucide-react`, já uma dependência do projeto) e
label. Em telas estreitas, um estado local (`useState`) controla a
visibilidade do drawer, com um botão hambúrguer visível apenas nesse
breakpoint (Tailwind `lg:hidden`); em telas largas, a sidebar é sempre
visível e fixa (`lg:flex`).

`src/app/(dashboard)/layout.tsx` passa a renderizar a sidebar ao lado do
`children`, substituindo o `<Header />` atual. O botão de logout (RF05)
reaproveita o hook `useLogout` já existente (`src/hooks/use-logout.ts`),
agora chamado a partir de um item no rodapé da sidebar em vez do header.

As páginas placeholder (RF06) seguem exatamente o padrão já usado em
`src/app/(dashboard)/page.tsx` (parágrafo centralizado avisando que a
funcionalidade "está em construção" e chega numa próxima spec) — uma por
rota nova (`transacoes/`, `regras/`, `fontes-renda/`,
`configuracao-tributaria/`, `auditoria/`).

O cadastro de categorias segue a arquitetura já estabelecida (ADR-004 do
PRD): leitura em `lib/queries/categorias.ts`, escrita em
`lib/actions/categorias.ts`, chamadas por Route Handlers em
`app/api/categorias/` e consumidas no client via TanStack Query
(`useCategorias`, `useCriarCategoria`, `useAtualizarCategoria`,
`useExcluirCategoria`). A tela `app/(dashboard)/categorias/page.tsx` lista
as categorias agrupadas por `tipo` (RF07); um botão "Nova categoria" e a
ação de editar cada linha abrem o mesmo componente de formulário dentro de
um `Dialog` centralizado (modal no meio da tela, não um painel lateral) —
o padrão de interação de referência que os formulários de regras
recorrentes, fontes de renda e transações devem reaproveitar em specs
futuras. O `Dialog` reaproveita a mesma base de `<dialog>` nativo do
`Sheet` usado na navegação mobile (foco/Esc/backdrop de graça), diferindo
apenas no dimensionamento (centralizado e do tamanho do conteúdo, em vez de
fixado a uma borda em altura cheia).

O schema `CategoriaInputSchema` (zod) valida `nome` (string não vazia,
`trim()`) e `tipo` (`enum(["receita", "despesa"])`), compartilhado entre o
formulário (`zodResolver`) e o Route Handler, conforme a skill `forms`. A
verificação de duplicidade (RF10) e o bloqueio de exclusão em uso (RF13)
são responsabilidade da camada `lib/actions/categorias.ts`, que trata o
erro de constraint retornado pelo Postgres (`unique_violation` /
`foreign_key_violation`) e o traduz para a mensagem amigável antes de
responder ao Route Handler — nunca expondo o erro cru do Postgres na UI
(skill `convencoes`, skill `seguranca`).

### Contratos (API / dados)

**Alteração de schema** (tabela `categories` já existente, sem mudança de
colunas):
```sql
alter table categories
  add constraint categories_user_tipo_nome_key
  unique (user_id, tipo, nome);
```
A comparação de unicidade (RF10) é feita de forma case-insensitive e
ignorando espaços nas pontas na camada de aplicação antes do insert/update
(normalização de `nome` via `trim()` + comparação `lower()` na query de
checagem), já que a constraint do banco por si só é case-sensitive.

**`GET /api/categorias`**
- 200 — lista de categorias do usuário autenticado, formato
  `{ id, nome, tipo, created_at }[]`.

**`POST /api/categorias`**
- Body: `{ "nome": string, "tipo": "receita" | "despesa" }`.
- 201 — categoria criada, body da categoria criada.
- 400 — validação zod falhou, body `{ "error": "Dados inválidos" }`.
- 409 — nome duplicado para o mesmo `user_id`/`tipo`, body
  `{ "error": "Já existe uma categoria com esse nome para este tipo" }`.

**`PATCH /api/categorias/:id`**
- Body: `{ "nome": string, "tipo": "receita" | "despesa" }`.
- 200 — categoria atualizada, body da categoria atualizada.
- 400/409 — mesmas condições do `POST`.

**`DELETE /api/categorias/:id`**
- 200 — categoria excluída.
- 409 — categoria em uso por `recurring_rules`/`transactions`, body
  `{ "error": "Esta categoria está em uso e não pode ser excluída" }`.

Rotas de página novas (todas sob `app/(dashboard)/`, protegidas pelo
`proxy.ts` existente): `/transacoes`, `/categorias`, `/regras`,
`/fontes-renda`, `/configuracao-tributaria`, `/auditoria`. `/` continua
sendo o Dashboard.

### Integrações externas

Nenhuma integração externa nova — reutiliza o client server do Supabase já
configurado (`lib/supabase/server.ts`, spec 001).

## Dependências

- Spec 001 (`auth-login`) — sessão, `proxy.ts`, componentes base
  (`Button`, `Input`, `Label`), paleta zinc.
- Tabela `categories` já criada no Supabase com RLS por `user_id`
  (pré-requisito operacional confirmado pelo usuário — fora desta spec).
- Tabelas `recurring_rules` e `transactions` já criadas no Supabase — usadas
  apenas para a checagem de vínculo do RF13, sem CRUD próprio nesta spec.
- `.agents/skills/arquitetura/`, `.agents/skills/convencoes/`,
  `.agents/skills/database/`, `.agents/skills/seguranca/`,
  `.agents/skills/tecnologias/forms/`, `.agents/skills/tecnologias/tanstack/`.

## Decisões técnicas (ADRs)

### ADR-001 — Sidebar substitui o header provisório, com logout embutido (atende: RF01, RF05)
- **Contexto:** o header da spec 001 é explicitamente provisório
  ("será substituído numa spec futura"). Era preciso decidir entre manter
  um header fixo acima da sidebar ou consolidar tudo em um único
  componente de navegação.
- **Decisão:** o header é removido; a sidebar passa a ser o único chrome
  de navegação persistente, com o botão de logout embutido nela (rodapé).
  No mobile, um header mínimo (só o botão hambúrguer) aparece apenas para
  abrir o drawer.
- **Motivo:** evita dois elementos de chrome concorrentes (header +
  sidebar) fazendo parcialmente a mesma função; simplifica o layout para
  um único ponto de navegação, conforme decisão do usuário.
- **Consequências:** o componente `components/layout/header.tsx` é
  removido; qualquer necessidade futura de conteúdo de topo (ex.: breadcrumb)
  exige nova decisão de layout.

### ADR-002 — Unicidade de categoria via constraint no banco (atende: RF10)
- **Contexto:** o PRD não define unicidade de `nome` em `categories`; a
  tabela já existe em produção exatamente como o PRD (sem constraint). Era
  preciso decidir entre validar duplicidade só na aplicação (query antes do
  insert) ou reforçar com uma constraint no Postgres.
- **Decisão:** adicionar `UNIQUE (user_id, tipo, nome)` na tabela existente
  via `ALTER TABLE`, mantida em paralelo com uma checagem amigável na
  camada de aplicação que traduz o erro de constraint (`23505`) para a
  mensagem do RF10.
- **Motivo:** só validar no app deixa uma janela de corrida (dois inserts
  quase simultâneos passariam pela checagem antes de qualquer um
  persistir); a constraint no banco é a única garantia real de
  unicidade — a validação de aplicação existe apenas para dar feedback
  imediato ao usuário sem esperar o erro do Postgres.
- **Consequências:** a action de criar/editar categoria precisa capturar e
  traduzir o código de erro `23505` do Postgres, em vez de propagá-lo cru.

### ADR-003 — Exclusão de categoria em uso é bloqueada, não em cascata (atende: RF13)
- **Contexto:** `recurring_rules` e `transactions` já existem no banco e
  referenciam `categoria_id`. Era preciso decidir o que acontece ao excluir
  uma categoria referenciada: excluir em cascata os registros dependentes,
  desassociar (`categoria_id = null`), ou bloquear a exclusão.
- **Decisão:** bloquear a exclusão (comportamento `RESTRICT` da FK já
  existente no banco) e exibir mensagem explicando o motivo.
- **Motivo:** excluir em cascata apagaria silenciosamente regras/transações
  reais do usuário; desassociar quebraria a categorização que é o
  diferencial do produto (ADR-002 do PRD). Bloquear é a opção que não perde
  dado nem quebra a integridade do modelo financeiro.
- **Consequências:** o usuário precisa primeiro remover ou recategorizar os
  vínculos (em specs futuras de regras/transações) antes de conseguir
  excluir a categoria — limitação aceita.

## Riscos e trade-offs

- **Risco:** o `ALTER TABLE` de ADR-002 roda direto no banco de produção
  (não há ambiente de homologação) → **Mitigação:** validar antes que não
  existam duplicidades já cadastradas para `(user_id, tipo, nome)`; se
  existirem, a constraint falha ao ser criada e precisa ser resolvida
  manualmente antes do deploy desta feature.
- **Risco:** como `recurring_rules` e `transactions` ainda não têm CRUD
  próprio, o bloqueio de exclusão (RF13) só é observável na prática depois
  que uma spec futura permitir criar registros que referenciam
  `categoria_id` → **Mitigação aceita:** o comportamento de RESTRICT já
  existe na FK do banco; o teste manual do critério de aceitação
  correspondente pode exigir inserir um registro de teste diretamente no
  Supabase até a spec de regras recorrentes existir.
- **Trade-off:** remover o header da spec 001 é uma mudança visual em cima
  de uma feature já concluída — aceito porque o próprio texto da spec 001
  já previa a substituição.

## Critérios de aceitação

> Verificado em 2026-10-14. RF01 (quantidade de itens), RF03/RF04 (drawer mobile) e
> RF06 (páginas "em construção") foram superados por specs posteriores: o menu evoluiu
> (specs 011, 032), a navegação mobile virou barra fixa no topo (ADR-051 do PRD) e as
> páginas foram implementadas nas specs 003–005.

- [x] (RF01) O sistema DEVE exibir a sidebar com os 7 itens de navegação em
  qualquer rota autenticada.
- [x] (RF02) QUANDO o usuário estiver em `/categorias`, o sistema DEVE
  destacar o item "Categorias" como ativo na sidebar.
- [x] (RF03) ONDE a tela for estreita, o sistema DEVE ocultar a sidebar por
  padrão e exibi-la como drawer ao tocar no botão de menu.
- [x] (RF04) QUANDO o usuário selecionar um item de menu no drawer mobile,
  o sistema DEVE fechar o drawer automaticamente.
- [x] (RF05) QUANDO o usuário acionar logout pela sidebar, o sistema DEVE
  encerrar a sessão e redirecionar para `/login`.
- [x] (RF06) QUANDO o usuário acessar Transações, Regras recorrentes,
  Fontes de renda, Configuração tributária ou Auditoria, o sistema DEVE
  exibir a página de "em construção" correspondente.
- [x] (RF07) QUANDO o usuário acessar Categorias, o sistema DEVE listar as
  categorias do usuário agrupadas por tipo e ordenadas por nome.
- [x] (RF08) QUANDO o usuário criar uma categoria com dados válidos, o
  sistema DEVE persisti-la e exibi-la na listagem.
- [x] (RF09) SE o formulário for enviado com nome vazio ou tipo não
  selecionado, ENTÃO o sistema DEVE bloquear o envio sem chamar o servidor.
- [x] (RF10) SE o nome já existir para o mesmo usuário e tipo, ENTÃO o
  sistema DEVE recusar a criação/edição com a mensagem de duplicidade.
- [x] (RF11) QUANDO o usuário editar uma categoria, o sistema DEVE
  atualizar os dados exibidos na listagem.
- [x] (RF12) QUANDO o usuário excluir uma categoria sem vínculos, o sistema
  DEVE removê-la da listagem.
- [x] (RF13) SE a categoria estiver em uso por uma regra recorrente ou
  transação, ENTÃO o sistema DEVE recusar a exclusão com a mensagem
  correspondente.

## Plano de implementação

1. Rodar o `ALTER TABLE` de ADR-002 no Supabase (constraint `UNIQUE`),
   após validar ausência de duplicidades existentes.
2. Criar `lib/schemas/categoria.schema.ts` (`CategoriaInputSchema`).
3. Criar `lib/queries/categorias.ts` (listar) e `lib/actions/categorias.ts`
   (criar/atualizar/excluir, com tradução dos erros `23505`/FK).
4. Criar `app/api/categorias/route.ts` (GET/POST) e
   `app/api/categorias/[id]/route.ts` (PATCH/DELETE).
5. Criar os hooks TanStack Query (`use-categorias.ts`) com `queryKey`
   centralizada e invalidação após cada mutation.
6. Criar o componente de sidebar (`components/layout/sidebar.tsx`) com os
   7 itens, estado ativo (RF02) e comportamento responsivo (RF03/RF04).
7. Atualizar `app/(dashboard)/layout.tsx` para renderizar a sidebar em vez
   do `<Header />`; mover o botão de logout para dentro da sidebar; remover
   `components/layout/header.tsx`.
8. Criar as páginas placeholder (`transacoes/`, `regras/`, `fontes-renda/`,
   `configuracao-tributaria/`, `auditoria/`), replicando o padrão do
   dashboard atual.
9. Criar `app/(dashboard)/categorias/page.tsx` (listagem agrupada por tipo)
   e o componente de formulário em `Dialog` centralizado reutilizável para
   criar/editar categoria.
10. Validar manualmente cada critério de aceitação listado acima.

## Skills relacionadas

- `.agents/skills/arquitetura/` — Route Handlers + TanStack Query, estrutura
  de pastas por tipo técnico (`lib/queries`, `lib/actions`, `lib/schemas`).
- `.agents/skills/convencoes/` — nomenclatura `snake_case`/português,
  mensagens de erro amigáveis sem detalhe técnico do Postgres.
- `.agents/skills/database/` — regras da tabela `categories` e das FKs com
  `recurring_rules`/`transactions`.
- `.agents/skills/seguranca/` — RLS por `user_id`, tradução de erro de
  banco para mensagem genérica.
- `.agents/skills/tecnologias/forms/` — schema zod compartilhado
  form↔Route Handler para `CategoriaInputSchema`.
- `.agents/skills/tecnologias/tanstack/` — `queryKey` de categorias e
  invalidação após mutation.
- `.agents/skills/tecnologias/nextjs/` — estrutura de rotas sob
  `(dashboard)` e cobertura do `proxy.ts`.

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
