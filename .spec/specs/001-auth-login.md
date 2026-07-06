# Spec 001 — Autenticação e tela de login

> Spec de feature (Spec-Driven Development). Deriva do PRD (`.spec/prd.md`) e o
> referencia.

| Campo | Valor |
|-------|-------|
| ID | 001 |
| Slug | `auth-login` |
| Status | Concluída |
| Criada em | 2026-07-06 |
| Atualizada em | 2026-07-06 |
| Responsável | Usuário (dono do produto) |

## Objetivo

Permitir que o usuário do Guardadinho entre no app com email e senha, mantendo
todas as telas protegidas contra acesso sem sessão válida. É a primeira feature
do projeto — pré-requisito para todo o resto, já que a RLS do Supabase
(`.spec/prd.md` → Restrições, RF07/RF08) só protege dados de verdade quando há
uma sessão autenticada por trás de cada requisição.

## Contexto

O projeto está em estado inicial (só o scaffold do Next.js), sem nenhuma UI,
sem shadcn/ui inicializado e sem as libs do Supabase instaladas. Esta spec
também é a que estabelece a base visual do produto (paleta de cor, componentes
de input reutilizáveis) que as próximas features (transações, regras
recorrentes, dashboard) vão reaproveitar.

## Escopo

**Dentro do escopo**
- Tela de login com email e senha.
- Logout.
- Proteção de rotas (redirecionar para `/login` quem não tem sessão válida).
- Aviso de sessão expirada quando o usuário é redirecionado por esse motivo.
- Inicialização do shadcn/ui e criação dos componentes de Input reutilizáveis
  (`Input`, `PasswordInput`, `Button`, `Label`) usados por este e por
  formulários futuros.
- Paleta de cor do produto: monocromática (zinc), modo claro apenas.
- Header simples e provisório com o botão de logout.

**Fora do escopo**
- "Esqueci minha senha" / recuperação de senha.
- Tela de primeiro acesso ou troca de senha obrigatória no primeiro login.
- Cadastro público de novos usuários (a conta é criada manualmente no painel
  do Supabase — já feito para o usuário atual).
- Autenticação via OAuth/SSO ou qualquer método além de email/senha.
- Modo escuro (dark mode) — o suporte que existia por padrão no scaffold do
  Next.js é removido nesta spec, não adaptado.
- Rate limiting ou bloqueio de tentativas (o Supabase já faz throttling
  nativo nos endpoints de Auth; ver `.spec/prd.md` → Restrições).

## Histórias de usuário

- **HU01** — Como usuário do Guardadinho, quero entrar com meu email e senha,
  para acessar meus dados financeiros de forma segura.
- **HU02** — Como usuário autenticado, quero poder encerrar minha sessão
  (logout), para garantir que ninguém mais acesse meus dados no mesmo
  dispositivo depois de mim.
- **HU03** — Como usuário, quero ser impedido de ver qualquer tela do app sem
  estar autenticado, para que meus dados financeiros fiquem protegidos mesmo
  se eu esquecer de fazer logout ou minha sessão expirar.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário (dono do produto) | Único ator — já possui conta criada manualmente no Supabase Auth (email/senha) |

## Requisitos Funcionais (EARS)

- **RF01** (HU03) — O sistema DEVE exigir uma sessão válida do Supabase Auth
  para exibir qualquer rota do app, exceto a própria tela de login.
  _(ubíquo)_
- **RF02** (HU01) — QUANDO o usuário envia o formulário de login com email e
  senha, o sistema DEVE validar as credenciais no Supabase Auth. _(evento)_
- **RF03** (HU01) — SE as credenciais forem inválidas, ENTÃO o sistema DEVE
  exibir "Email ou senha inválidos" e manter o usuário na tela de login, sem
  redirecionar. _(indesejado)_
- **RF04** (HU01) — QUANDO as credenciais forem válidas, o sistema DEVE criar
  a sessão e redirecionar o usuário para o dashboard (`/`). _(evento)_
- **RF05** (HU01) — SE o campo de email ou o campo de senha estiver vazio,
  ENTÃO o sistema DEVE bloquear o envio do formulário antes de qualquer
  chamada ao Supabase, destacando o campo pendente. _(indesejado)_
- **RF06** (HU01) — ENQUANTO a requisição de login estiver em andamento, o
  sistema DEVE manter o botão "Entrar" desabilitado, evitando múltiplos
  envios simultâneos. _(estado)_
- **RF07** (HU01) — SE ocorrer falha de rede/conexão ao tentar autenticar,
  ENTÃO o sistema DEVE tentar novamente automaticamente até 5 vezes antes de
  exibir ao usuário o erro retornado pelo Supabase. _(indesejado)_
- **RF08** (HU03) — SE o usuário sem sessão válida tentar acessar qualquer
  rota protegida, ENTÃO o sistema DEVE redirecioná-lo para `/login`.
  _(indesejado)_
- **RF09** (HU03) — SE a sessão expirar enquanto o usuário navega pelo app,
  ENTÃO o sistema DEVE redirecioná-lo para `/login` exibindo um aviso de que
  a sessão expirou. _(indesejado)_
- **RF10** (HU03) — QUANDO um usuário já autenticado acessa a tela de login
  diretamente, o sistema DEVE redirecioná-lo para o dashboard. _(evento)_
- **RF11** (HU02) — QUANDO o usuário aciona a ação de logout, o sistema DEVE
  encerrar a sessão e redirecioná-lo para `/login`. _(evento)_

## Requisitos Não-Funcionais

- **RNF01** — Sem alvo de performance formal (p95/p99) — herda a decisão do
  PRD de uso pessoal sem SLA (`.spec/prd.md` → Restrições).
- **RNF02** — O formulário de login DEVE ter labels associados a cada input,
  ser inteiramente navegável por teclado (Tab/Enter), manter foco visível, e
  atender contraste mínimo AA (WCAG) entre texto e fundo.
- **RNF03** — A interface DEVE usar exclusivamente o esquema de cores em modo
  claro (paleta monocromática zinc, sem cor de destaque separada), sem
  suporte a modo escuro nesta fase.
- **RNF04** — Nenhuma chave do Supabase além das variáveis públicas
  (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) DEVE
  ser exposta ou commitada — consistente com RNF05 do PRD.
- **RNF05** — O retry automático (RF07) DEVE se limitar a falhas de
  rede/conexão — nunca reprocessar automaticamente uma tentativa após um
  erro de credencial inválida (401).

## Design técnico

O formulário de login é um Client Component (`"use client"`) usando
`react-hook-form` com `zodResolver(LoginInputSchema)`. O submit dispara uma
mutation do TanStack Query que chama `POST /api/auth/login` via `fetch` —
consistente com a ADR-004 do PRD (toda mutation passa por Route Handler, não
por Server Action).

O Route Handler usa o client **server** do Supabase (`@supabase/ssr`,
`createServerClient`) para chamar `signInWithPassword`, e repassa os cookies
de sessão (`Set-Cookie`) gerados pelo SDK na resposta HTTP.

Um `src/proxy.ts` intercepta toda requisição (exceto assets estáticos e a
própria `/login`): renova a sessão perto de expirar via
`createServerClient` + `getUser()`, e decide o redirecionamento (RF08, RF09,
RF10). É o ponto único de decisão de acesso — nenhuma `page.tsx` precisa
checar sessão manualmente. (No Next.js 16, este arquivo é `proxy.ts` com
função exportada `proxy` — `middleware.ts`/`middleware` foi renomeado e é
deprecated nesta versão; descoberto ao consultar
`node_modules/next/dist/docs/` conforme o `AGENTS.md` instrui.)

O logout segue o mesmo padrão: um botão no header aciona uma mutation que
chama `POST /api/auth/logout`, o Route Handler chama `supabase.auth.signOut()`
e limpa os cookies; o client redireciona para `/login` ao concluir.

Os componentes de UI (`Input`, `PasswordInput`, `Button`, `Label`) são
inicializados via shadcn/ui com a cor base `zinc` (sem accent color) em
`components/ui/`, e ficam disponíveis para reuso pelas próximas features.
`PasswordInput` inclui um toggle de mostrar/ocultar senha. Mensagens de erro e
de aviso (sessão expirada) usam um componente de toast (ex.: Sonner,
integrado ao shadcn/ui).

### Contratos (API / dados)

**`POST /api/auth/login`**
- Body: `{ "email": string, "password": string }`
- 200 — sessão criada (cookies via `Set-Cookie`), body `{ "ok": true }`.
- 400 — validação zod falhou (campo vazio ou email malformado), body
  `{ "error": "Dados inválidos" }`.
- 401 — credenciais incorretas, body `{ "error": "Email ou senha inválidos" }`.
- Erro de rede/timeout — tratado no client via retry automático (RF07), sem
  contrato de resposta específico (a requisição nem chega a se completar).

**`POST /api/auth/logout`**
- Sem body.
- 200 — sessão encerrada, cookies de sessão limpos.

**`src/proxy.ts`** (contrato de comportamento, não é um endpoint HTTP)
- Toda requisição fora de `/login` e assets estáticos exige sessão válida;
  na ausência, responde com redirect (307) para `/login`.
- Requisição para `/login` com sessão válida já existente redireciona (307)
  para `/` (dashboard).

Não há tabela nova — a sessão vive inteiramente em cookies gerenciados pelo
`@supabase/ssr`.

### Integrações externas

- **Supabase Auth**, ambiente único (produção — projeto cloud já criado, sem
  sandbox, conforme decisão do setup do projeto).
- Método: email/senha. Sem OAuth, sem escopos adicionais de permissão — a
  autorização de dado já é resolvida via RLS (`.agents/skills/seguranca/`),
  não faz parte desta integração de autenticação em si.
- Dependências novas: `@supabase/supabase-js`, `@supabase/ssr`.
- Variáveis de ambiente: `NEXT_PUBLIC_SUPABASE_URL`,
  `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (nomenclatura atual do Supabase —
  substitui o `NEXT_PUBLIC_SUPABASE_ANON_KEY` registrado no `.env.example`
  original do setup do projeto; a spec inclui corrigir esse arquivo).

## Dependências

- `.spec/prd.md` — ADR-003 (Supabase Auth email/senha, sem gate adicional),
  ADR-004 (Route Handlers, não Server Actions), RF07/RF08 (redirecionamento
  em falha de sessão/RLS).
- Usuário já provisionado manualmente no Supabase Auth (pré-requisito
  operacional — confirmado como já feito).
- Nenhuma spec anterior — esta é a spec 001, primeira do projeto.

## Decisões técnicas (ADRs)

### ADR-001 — Login/logout via Route Handler, não chamada direta client-side (atende: RF02, RF04, RF11)
- **Contexto:** a documentação oficial do Supabase costuma recomendar chamar
  `signInWithPassword` direto de um client Supabase no browser. O PRD do
  projeto, porém, já decidiu que toda mutation passa por Route Handler
  (ADR-004 do PRD), para manter um único padrão de acesso a dado.
- **Decisão:** `POST /api/auth/login` e `POST /api/auth/logout` usam o client
  **server** do Supabase, chamado de dentro do Route Handler.
- **Motivo:** consistência arquitetural — evita ter duas formas diferentes de
  falar com o Supabase (uma para auth, outra para dados) no mesmo projeto.
- **Consequências:** um pouco mais de código boilerplate no Route Handler
  para repassar corretamente os cookies `Set-Cookie` da resposta do Supabase,
  em troca de um padrão único no projeto inteiro.

### ADR-002 — Proteção de rotas via `src/proxy.ts` (atende: RF08, RF09, RF10)
- **Contexto:** era preciso decidir entre checagem manual de sessão em cada
  `page.tsx` ou um ponto central de decisão. Nomeado inicialmente como
  `middleware.ts` no design — corrigido para `proxy.ts` ao consultar
  `node_modules/next/dist/docs/` (Next.js 16 renomeou e deprecou o arquivo
  `middleware.ts`/função `middleware` em favor de `proxy.ts`/`proxy`).
- **Decisão:** `src/proxy.ts` intercepta toda requisição, renova a sessão
  perto de expirar e redireciona conforme o estado de autenticação.
- **Motivo:** é o padrão oficial recomendado pelo Supabase para Next.js App
  Router (adaptado ao nome de arquivo atual desta versão); evita duplicar a
  checagem de sessão em cada página nova.
- **Consequências:** toda rota nova precisa estar coberta pelo matcher em
  `src/proxy.ts` — documentado como cuidado permanente na skill
  `.agents/skills/tecnologias/nextjs/` ao adicionar páginas futuras.

### ADR-003 — Paleta monocromática (zinc), modo claro apenas (atende: escopo de design desta spec)
- **Contexto:** o projeto não tinha nenhuma paleta de cor definida; o pedido
  do usuário foi "modo claro, contraste leve, sem cores neon".
- **Decisão:** inicializar o shadcn/ui com a cor base `zinc`, sem uma cor de
  destaque (accent) separada — botões primários e elementos de foco usam
  tons de `zinc` escuro (ex.: `zinc-800`); mensagens de erro usam `red-700`
  apenas no texto. O suporte a modo escuro que existia por padrão no
  `globals.css` do scaffold é removido, não adaptado.
- **Motivo:** pedido explícito do usuário; evita a complexidade de manter
  dois temas sem necessidade declarada.
- **Consequências:** se o modo escuro for desejado no futuro, vira uma nova
  spec/ADR — não há retrofit automático planejado.

### ADR-004 — Retry automático limitado a falhas de rede (atende: RF07)
- **Contexto:** o usuário pediu retry automático (até 5 tentativas) em caso
  de erro ao logar.
- **Decisão:** o retry se aplica **apenas** a falhas de rede/conexão
  (timeout, indisponibilidade do Supabase) — nunca a uma resposta de
  credencial inválida (401), que é exibida ao usuário imediatamente.
- **Motivo:** repetir uma tentativa com a mesma senha errada não muda o
  resultado e só atrasa o feedback ao usuário.
- **Consequências:** a camada de mutation (TanStack Query) precisa
  distinguir o tipo de erro (falha de rede vs. resposta HTTP 401) para
  decidir se aciona o retry.

## Riscos e trade-offs

- **Risco:** um matcher mal configurado no `src/proxy.ts` pode bloquear
  acidentalmente uma rota que deveria ser pública (assets estáticos,
  favicon) → **Mitigação:** matcher explícito excluindo `_next/static`,
  `_next/image`, `favicon.ico` e a própria rota `/login`.
- **Risco:** sem "esqueci minha senha" nesta spec, se o usuário esquecer a
  senha ele fica sem forma de recuperá-la pela UI → **Mitigação aceita:**
  reset manual direto no painel do Supabase, fora do app — limitação
  conhecida e aceita para o MVP.
- **Trade-off:** remover o suporte a modo escuro que já existia por padrão no
  scaffold do Next.js, a favor da simplicidade — aceito por pedido explícito
  do usuário.

## Critérios de aceitação

- [ ] (RF02, RF04) QUANDO o usuário envia o formulário com email e senha
  corretos, o sistema DEVE autenticar e redirecionar para o dashboard (`/`).
- [ ] (RF03) SE as credenciais estiverem incorretas, ENTÃO o sistema DEVE
  exibir "Email ou senha inválidos" sem sair da tela de login.
- [ ] (RF05) SE o campo de email ou de senha estiver vazio, ENTÃO o sistema
  DEVE impedir o envio e destacar o campo pendente, sem chamar o Supabase.
- [ ] (RF06) ENQUANTO a requisição de login estiver pendente, o sistema DEVE
  manter o botão "Entrar" desabilitado.
- [ ] (RF08) SE um usuário sem sessão válida acessar qualquer rota protegida,
  ENTÃO o sistema DEVE redirecioná-lo para `/login`.
- [ ] (RF09) SE a sessão expirar durante a navegação, ENTÃO o sistema DEVE
  redirecionar para `/login` exibindo um aviso de expiração.
- [ ] (RF10) QUANDO um usuário autenticado acessa `/login` diretamente, o
  sistema DEVE redirecioná-lo para o dashboard.
- [ ] (RF11) QUANDO o usuário aciona logout, o sistema DEVE encerrar a sessão
  e redirecionar para `/login`.
- [ ] (RF07) SE ocorrer falha de rede ao autenticar, ENTÃO o sistema DEVE
  tentar novamente automaticamente até 5 vezes antes de exibir o erro
  retornado pelo Supabase.

## Plano de implementação

1. Instalar `@supabase/supabase-js` e `@supabase/ssr`; atualizar
   `.env.example` para `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` e preencher
   `.env.local` com os valores reais do projeto.
2. Inicializar shadcn/ui com a cor base `zinc`; criar os componentes
   `Input`, `PasswordInput`, `Button`, `Label` em `components/ui/`.
3. Criar os clients Supabase server-side (`lib/supabase/server.ts` para
   Route Handlers, `lib/supabase/middleware.ts` para o proxy) — sem client
   de browser, já que a ADR-001 mantém login/logout exclusivamente via
   Route Handler.
4. Criar `lib/schemas/auth.schema.ts` com `LoginInputSchema` (zod).
5. Criar `app/api/auth/login/route.ts` e `app/api/auth/logout/route.ts`.
6. Criar `src/proxy.ts` com a lógica de renovação de sessão e
   redirecionamento (Next.js 16: `proxy.ts`/`proxy`, não
   `middleware.ts`/`middleware`).
7. Criar a página `app/login/page.tsx` com o formulário de login.
8. Criar `components/layout/header.tsx` (simples, provisório) com o botão de
   logout.
9. Ajustar `src/app/globals.css`: remover o bloco `@media
   (prefers-color-scheme: dark)` e aplicar a paleta `zinc`.
10. Validar manualmente cada critério de aceitação listado acima.

## Skills relacionadas

- `.agents/skills/seguranca/` — RLS, autenticação Supabase Auth, tratamento
  de erro genérico ao usuário, política de segredos.
- `.agents/skills/tecnologias/supabase/` — client server vs. browser,
  tratamento explícito de `{ data, error }`.
- `.agents/skills/tecnologias/forms/` — schema zod compartilhado entre form
  e Route Handler, uso de `zodResolver`.
- `.agents/skills/convencoes/` — mensagens de erro em português, formatação.
- `.agents/skills/arquitetura/` — Route Handlers em vez de Server Actions,
  estrutura de pastas por tipo técnico.
- `.agents/skills/tecnologias/nextjs/` — comportamento do `proxy.ts` e do
  App Router nesta versão (16.2.10).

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
