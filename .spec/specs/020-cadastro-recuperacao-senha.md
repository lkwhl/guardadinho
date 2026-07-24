# Spec 020 — Cadastro público e recuperação de senha

> Spec de feature (Spec-Driven Development). Deriva do PRD (`.spec/prd.md`) e o
> referencia.

| Campo | Valor |
|-------|-------|
| ID | 020 |
| Slug | `cadastro-recuperacao-senha` |
| Status | Concluída |
| Criada em | 2026-07-24 |
| Atualizada em | 2026-07-24 |
| Responsável | Usuário (dono do produto) |

## Objetivo

Permitir que qualquer pessoa (a começar pela Pâmela) crie a própria conta no
Guardadinho sem depender do dono do produto criá-la manualmente no painel do
Supabase, e permitir que qualquer usuário recupere o acesso quando esquecer a
senha ou queira trocá-la estando autenticado — sem isso, uma senha esquecida
é um beco sem saída fora do app.

## Contexto

A tela de login (spec 001, `Concluída`) já existe e cobre email/senha,
logout e proteção de rotas via `src/proxy.ts`, mas excluiu explicitamente
"esqueci minha senha" e "cadastro público" do escopo — na época havia um
único usuário, criado manualmente no painel do Supabase. O PRD (`ADR-003`)
foi revertido nesta mesma sessão: o cadastro manual deixou de ser prático
como mecanismo de onboarding assim que a Pâmela passou a ser uma segunda
usuária real da V1. Esta spec cobre a lacuna que fica: cadastro público
aberto, verificação de email, recuperação de senha deslogado e troca de
senha autenticado — reaproveitando os padrões técnicos já estabelecidos pela
spec 001 (Route Handler + client server do Supabase, schema zod
compartilhado, componentes `Input`/`PasswordInput`/`Button`/`Label`,
`src/proxy.ts` como ponto único de decisão de acesso).

## Escopo

**Dentro do escopo**
- Tela de cadastro (`/signup`): email, senha e confirmação de senha.
- Cadastro público totalmente aberto — qualquer pessoa com a URL pode criar
  conta, sem convite/allowlist/aprovação manual (PRD ADR-003).
- Verificação de email obrigatória antes da conta poder logar (PRD ADR-003).
- Tela "confirme seu email" exibida logo após o cadastro.
- Tela "esqueci minha senha" (`/forgot-password`): solicita o link de
  redefinição por email, com mensagem de sucesso sempre genérica
  (independente de o email existir ou não no sistema).
- Tela "definir nova senha" (`/reset-password`): acessada pelo link do
  email, autentica automaticamente ao concluir e redireciona pro dashboard.
- Página `/account`: formulário mínimo para trocar a senha estando
  autenticado (nova senha + confirmação, sem exigir a senha atual).
- Rota de callback que troca o código do link de email (confirmação de
  cadastro ou de recuperação) por uma sessão válida antes de redirecionar.
- Link "criar conta" e link "esqueci minha senha" adicionados à tela de
  login existente (`src/components/auth/login-form.tsx`).
- Link "Conta" no header, visível a qualquer usuário autenticado.
- Atualização de `src/proxy.ts` (`PUBLIC_PAGE_ROUTES`) para as novas rotas
  públicas (`/signup`, `/forgot-password`, `/reset-password` e a rota de
  callback).
- Customização em pt-BR dos templates de email do Supabase usados por esta
  spec (confirmação de conta, redefinição de senha).
- Requisito mínimo de 8 caracteres para senha em cadastro, redefinição e
  troca autenticada.
- Mensagem sempre genérica também no cadastro quando o email informado já
  tem conta (mesmo princípio anti-enumeração do "esqueci minha senha"),
  para não revelar quais emails já estão cadastrados.

**Fora do escopo**
- Login e logout — já implementados (spec 001, `Concluída`); esta spec só
  adiciona links de navegação ao formulário existente.
- Autenticação via OAuth/SSO ou qualquer método além de email/senha (PRD,
  Restrições → Segurança).
- Cadastro restrito por convite, allowlist de email ou aprovação manual — o
  cadastro é totalmente aberto (PRD ADR-003).
- Rate limiting, CAPTCHA ou qualquer proteção anti-abuso além do throttling
  nativo do Supabase Auth (PRD, Restrições → Segurança; skill `seguranca`).
- Onboarding, tutorial ou tour guiado após o primeiro cadastro.
- Seed de categorias, regras recorrentes ou qualquer dado inicial para o
  novo usuário — a conta nasce vazia, como já acontecia com o usuário
  original.
- Tela de configurações completa — `/account` é uma página mínima só para
  troca de senha, não um hub de preferências.
- Exigir a senha atual para trocar a senha estando autenticado em
  `/account` — a troca usa a sessão já autenticada.
- Exclusão de conta ou qualquer gerenciamento de perfil além da senha.
- Configuração de SMTP no painel do Supabase — já está configurado
  (assumido pelo usuário); esta spec só depende de o toggle "Confirm email"
  estar habilitado, o que fica registrado como dependência a verificar (ver
  Dependências).

## Histórias de usuário

- **HU01** — Como visitante do Guardadinho, quero criar minha própria conta
  com email e senha, para começar a usar o produto sem depender de alguém
  criar minha conta manualmente.
- **HU02** — Como pessoa que acabou de se cadastrar, quero confirmar meu
  email antes de conseguir entrar, para que só o dono real do email consiga
  ativar a conta.
- **HU03** — Como usuário que esqueceu a senha, quero solicitar um link de
  redefinição pelo meu email, para recuperar o acesso sem precisar pedir
  ajuda a ninguém.
- **HU04** — Como usuário que recebeu o link de redefinição, quero definir
  uma nova senha e já entrar direto no app, para não ter que logar de novo
  logo em seguida.
- **HU05** — Como usuário autenticado, quero trocar minha senha quando
  quiser, para manter minha conta segura sem precisar sair e usar o fluxo de
  "esqueci minha senha".

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Visitante (novo usuário, ex.: Pâmela) | Cria a própria conta via `/signup`; confirma o email antes do primeiro login |
| Usuário deslogado que esqueceu a senha | Solicita e conclui a redefinição via `/forgot-password` → `/reset-password` |
| Usuário autenticado (qualquer conta) | Troca a própria senha via `/account` |

## Requisitos Funcionais (EARS)

- **RF01** (HU01) — QUANDO um visitante envia o formulário de cadastro com
  email, senha e confirmação de senha válidos, o sistema DEVE criar a conta
  no Supabase Auth e exibir a tela "confirme seu email". _(evento)_
- **RF02** (HU01) — SE a senha e a confirmação de senha não coincidirem,
  ENTÃO o sistema DEVE bloquear o envio do formulário antes de qualquer
  chamada ao Supabase, destacando o campo de confirmação. _(indesejado)_
- **RF03** (HU01) — SE a senha informada no cadastro tiver menos de 8
  caracteres, ENTÃO o sistema DEVE bloquear o envio do formulário antes de
  qualquer chamada ao Supabase, destacando o campo de senha. _(indesejado)_
- **RF04** (HU01) — SE o campo de email, senha ou confirmação de senha
  estiver vazio, ENTÃO o sistema DEVE bloquear o envio do formulário antes
  de qualquer chamada ao Supabase, destacando o campo pendente.
  _(indesejado)_
- **RF05** (HU01) — QUANDO o cadastro é enviado para um email que já possui
  conta, o sistema DEVE exibir a mesma tela "confirme seu email" que exibe
  para um cadastro novo, sem revelar que o email já está em uso. _(evento)_
- **RF06** (HU01) — ENQUANTO a requisição de cadastro estiver em andamento,
  o sistema DEVE manter o botão de envio desabilitado, evitando múltiplos
  envios simultâneos. _(estado)_
- **RF07** (HU02) — SE uma conta não confirmada tentar fazer login, ENTÃO o
  sistema DEVE recusar o login e exibir uma mensagem orientando a confirmar
  o email antes de entrar. _(indesejado)_
- **RF08** (HU02) — QUANDO o usuário clica no link de confirmação de
  cadastro recebido por email, o sistema DEVE ativar a conta, autenticar o
  usuário e redirecionar para o dashboard (`/`) — mesma lógica de sessão
  automática do RF13/ADR-002, já que a troca do código por sessão
  (`exchangeCodeForSession`) não distingue confirmação de cadastro de
  recuperação de senha. _(evento)_
- **RF09** (HU03) — QUANDO o usuário envia o formulário de "esqueci minha
  senha" com um email, o sistema DEVE solicitar ao Supabase Auth o envio do
  link de redefinição para aquele email, sem revelar se o email existe ou
  não no sistema, e exibir sempre a mesma mensagem de sucesso. _(evento)_
- **RF10** (HU03) — SE o campo de email do formulário de "esqueci minha
  senha" estiver vazio ou malformado, ENTÃO o sistema DEVE bloquear o envio
  antes de qualquer chamada ao Supabase, destacando o campo. _(indesejado)_
- **RF11** (HU04) — QUANDO o usuário clica no link de redefinição de senha
  recebido por email, o sistema DEVE estabelecer uma sessão de recuperação e
  exibir a tela de definir nova senha. _(evento)_
- **RF12** (HU04) — SE o link de redefinição estiver expirado ou inválido,
  ENTÃO o sistema DEVE exibir uma mensagem de erro e oferecer a opção de
  solicitar um novo link, sem expor detalhes técnicos do Supabase.
  _(indesejado)_
- **RF13** (HU04) — QUANDO o usuário envia a nova senha (com confirmação)
  durante uma sessão de recuperação válida, o sistema DEVE atualizar a
  senha, manter o usuário autenticado e redirecionar para o dashboard (`/`).
  _(evento)_
- **RF14** (HU04) — SE a nova senha e a confirmação não coincidirem, ou a
  nova senha tiver menos de 8 caracteres, ENTÃO o sistema DEVE bloquear o
  envio do formulário de definir nova senha antes de qualquer chamada ao
  Supabase, destacando o campo correspondente. _(indesejado)_
- **RF15** (HU04) — SE alguém acessar `/reset-password` sem uma sessão de
  recuperação válida, ENTÃO o sistema DEVE redirecionar para
  `/forgot-password`. _(indesejado)_
- **RF16** (HU05) — QUANDO um usuário autenticado envia o formulário de
  troca de senha em `/account` com nova senha e confirmação válidas, o
  sistema DEVE atualizar a senha da conta sem exigir a senha atual e exibir
  confirmação de sucesso. _(evento)_
- **RF17** (HU05) — SE a nova senha e a confirmação não coincidirem, ou a
  nova senha tiver menos de 8 caracteres, ENTÃO o sistema DEVE bloquear o
  envio do formulário de troca de senha em `/account` antes de qualquer
  chamada ao Supabase, destacando o campo correspondente. _(indesejado)_
- **RF18** (HU01, HU03, HU04, HU05) — SE ocorrer falha de rede/conexão em
  qualquer uma das mutations desta spec (cadastro, esqueci senha, definir
  nova senha, trocar senha), ENTÃO o sistema DEVE tentar novamente
  automaticamente até 5 vezes antes de exibir ao usuário o erro retornado
  pelo Supabase — mesmo padrão do login (spec 001, RF07/ADR-008).
  _(indesejado)_

## Requisitos Não-Funcionais

- **RNF01** — Sem alvo de performance formal (p95/p99) — herda a decisão do
  PRD de uso pessoal sem SLA (`.spec/prd.md` → Restrições).
- **RNF02** — Todos os formulários desta spec (`/signup`, `/forgot-password`,
  `/reset-password`, `/account`) DEVEM ter labels associados a cada input,
  ser inteiramente navegáveis por teclado (Tab/Enter), manter foco visível,
  e atender contraste mínimo AA (WCAG) — mesmo padrão RNF02 da spec 001.
- **RNF03** — Nenhuma chave do Supabase além das variáveis públicas já
  existentes DEVE ser exposta ou commitada — consistente com RNF05 do PRD.
- **RNF04** — O retry automático (RF18) DEVE se limitar a falhas de
  rede/conexão — nunca reprocessar automaticamente uma tentativa após uma
  resposta de erro do Supabase (ex.: senha fraca, link expirado) — mesmo
  princípio do ADR-008 da spec 001.
- **RNF05** — Sem rate limiting ou CAPTCHA adicional nesta spec — o
  throttling nativo dos endpoints de Auth do Supabase é considerado
  suficiente para o volume esperado, mesmo com cadastro público aberto (PRD,
  Restrições → Segurança, ADR-003).
- **RNF06** — Nenhuma resposta desta spec (cadastro, esqueci senha) DEVE
  permitir distinguir, pelo conteúdo ou tempo de resposta observável na UI,
  se um email já possui conta no sistema (RF05, RF09).

## Design técnico

Os quatro formulários novos (`/signup`, `/forgot-password`,
`/reset-password`, `/account`) seguem exatamente o padrão da spec 001:
Client Components com `react-hook-form` + `zodResolver`, um schema zod por
formulário em `lib/schemas/auth.schema.ts` (reaproveitando o arquivo já
existente), submit via mutation do TanStack Query chamando um Route Handler
por `fetch` (`lib/http-error.ts`), e toasts (Sonner) para mensagens de erro
e sucesso.

Cada Route Handler usa o client **server** do Supabase (`@supabase/ssr`) —
nunca um client de browser direto — consistente com a ADR-005 do PRD
(herdada da ADR-001 da spec 001):
- `POST /api/auth/signup` chama `supabase.auth.signUp`.
- `POST /api/auth/forgot-password` chama
  `supabase.auth.resetPasswordForEmail`, sempre retornando sucesso
  genérico ao client independentemente do resultado real (RF09/RNF06) —
  a única forma de o client saber que algo deu errado é uma falha de
  rede/validação, nunca "email não encontrado".
- `POST /api/auth/reset-password` e `POST /api/auth/change-password`
  chamam `supabase.auth.updateUser({ password })`; a diferença entre os
  dois é apenas o tipo de sessão presente no momento da chamada (sessão de
  recuperação vs. sessão autenticada normal) — o Supabase trata as duas da
  mesma forma.

O link de confirmação de cadastro e o link de redefinição de senha do
Supabase apontam para uma nova rota de callback (`GET /auth/callback`), que
troca o código recebido por uma sessão válida (`exchangeCodeForSession`,
padrão `@supabase/ssr` para Next.js) e então redireciona conforme um
parâmetro `next` definido por quem gerou o link: para `/` quando é
confirmação de cadastro (RF08 — a troca de código já autentica, então não
há como redirecionar para `/login` sem um `signOut` deliberado sem ganho de
segurança, mesmo raciocínio do ADR-002), ou para `/reset-password` quando é
recuperação de senha (RF11), já com a sessão de recuperação ativa via
cookie. Em `src/proxy.ts`, `/signup`, `/signup/confirm-email` e
`/forgot-password` entram em `PUBLIC_PAGE_ROUTES` (acessíveis sem sessão;
redirecionam para `/` se já houver sessão). `/auth/callback` e
`/reset-password` ficam numa lista separada de bypass total do proxy — não
apenas "públicas", mas fora da regra "pública + sessão → dashboard", já que
ambas legitimamente lidam com sessão sem que isso deva gerar redirecionamento
automático. `/account` permanece protegida por exigir sessão (comportamento
padrão do proxy para qualquer rota fora das listas acima).

`/reset-password` verifica no próprio Server Component se existe uma sessão
válida antes de renderizar o formulário — na ausência, redireciona para
`/forgot-password` (RF15); não distingue uma sessão de recuperação de uma
sessão normal (o Supabase não expõe essa distinção via `getUser()`), o que é
aceitável já que possuir qualquer sessão válida é suficiente para trocar a
própria senha.

O login (`POST /api/auth/login`, spec 001) recebe um ajuste mínimo: quando
o Supabase recusa o login por email não confirmado, o Route Handler
distingue esse caso do de credencial inválida e retorna uma mensagem
diferente para o client renderizar (RF07), sem alterar o contrato de
sucesso existente.

### Contratos (API / dados)

**`POST /api/auth/signup`**
- Body: `{ "email": string, "password": string }`
- 200 — cadastro solicitado (independente de o email já existir — RF05),
  body `{ "ok": true }`.
- 400 — validação zod falhou (campo vazio, email malformado, senha curta,
  confirmação não coincide), body `{ "error": "Dados inválidos" }`.
- Erro de rede/timeout — tratado no client via retry automático (RF18).

**`POST /api/auth/forgot-password`**
- Body: `{ "email": string }`
- 200 — sempre, independente de o email existir (RF09/RNF06), body
  `{ "ok": true }`.
- 400 — validação zod falhou (email vazio ou malformado), body
  `{ "error": "Dados inválidos" }`.
- Erro de rede/timeout — tratado no client via retry automático (RF18).

**`POST /api/auth/reset-password`**
- Body: `{ "password": string }` (exige sessão de recuperação válida via
  cookie).
- 200 — senha atualizada, sessão mantida, body `{ "ok": true }`.
- 400 — validação zod falhou, body `{ "error": "Dados inválidos" }`.
- 401 — sem sessão de recuperação válida, body
  `{ "error": "Link de redefinição inválido ou expirado" }`.

**`POST /api/auth/change-password`**
- Body: `{ "password": string }` (exige sessão autenticada normal via
  cookie).
- 200 — senha atualizada, body `{ "ok": true }`.
- 400 — validação zod falhou, body `{ "error": "Dados inválidos" }`.
- 401 — sem sessão autenticada, tratado pelo `src/proxy.ts` antes de a
  requisição chegar ao Route Handler.

**`GET /auth/callback`**
- Query: `code` (gerado pelo Supabase) e `next` (definido por quem gerou o
  link — `/` para signup, `/reset-password` para recuperação de senha).
- Sucesso — troca o código por sessão e redireciona (307) para o valor de
  `next`.
- Falha (código inválido/expirado) — redireciona (307) para `/forgot-password`
  (quando `next` era `/reset-password`) ou `/login` (demais casos), com um
  parâmetro que dispara um toast de erro genérico.

Não há tabela nova — todas as sessões e contas vivem no Supabase Auth,
mesma base da spec 001.

### Integrações externas

- **Supabase Auth**, mesmo projeto/ambiente único já usado pelo login (spec
  001) — sem sandbox separado.
- Métodos usados: `signUp`, `resetPasswordForEmail`, `updateUser`,
  `exchangeCodeForSession`. Sem OAuth, sem escopos adicionais.
- Dependência operacional: o toggle "Confirm email" (verificação de conta
  obrigatória) precisa estar habilitado no painel do Supabase Auth — a
  spec assume que sim, mas isso deve ser confirmado durante a implementação
  (`sdd-exec`), já que não é algo verificável no código.
- Dependência operacional: os templates de email de "Confirm signup" e
  "Reset password" no painel do Supabase Auth precisam ser customizados em
  pt-BR como parte da implementação desta spec — não é algo versionado no
  código do repositório.
- SMTP já configurado no projeto Supabase (assumido pelo usuário nesta
  spec) — sem trabalho de infra adicional previsto aqui.

## Dependências

- `.spec/specs/001-auth-login.md` — reaproveita `Input`, `PasswordInput`,
  `Button`, `Label`, o client server do Supabase, o padrão de retry
  (ADR-008) e o `src/proxy.ts` como ponto único de decisão de acesso; esta
  spec estende (não substitui) o formulário de login com dois novos links.
- `.spec/prd.md` — ADR-003 (revertida nesta sessão para permitir cadastro
  público), Restrições → Segurança (sem rate limiting).
- Toggle "Confirm email" habilitado no painel do Supabase Auth (dependência
  operacional a confirmar na implementação, não verificável no código).
- Templates de email do Supabase customizados em pt-BR (trabalho de
  implementação, não de código versionado).

## Decisões técnicas (ADRs)

### ADR-001 — Cadastro e redefinição de senha usam mensagem sempre genérica quando o email já existe/não existe (atende: RF05, RF09, RNF06)
- **Contexto:** tanto o cadastro quanto o "esqueci minha senha" recebem um
  email como entrada; em ambos os casos, uma resposta diferente para
  "email já cadastrado" vs. "email disponível" (ou "email existe" vs. "não
  existe") permite a qualquer visitante descobrir quais emails têm conta no
  Guardadinho, só tentando cadastrar ou pedir redefinição para uma lista de
  endereços.
- **Decisão:** as duas rotas (`/api/auth/signup` e
  `/api/auth/forgot-password`) sempre retornam sucesso ao client,
  independentemente do resultado real da chamada ao Supabase relacionada à
  existência do email; a única forma de saber se algo funcionou é
  efetivamente checar o próprio email.
- **Motivo:** evita enumeração de usuários (vetor comum mesmo em apps
  pequenos que lidam com dado financeiro) sem exigir nenhuma infra extra
  (CAPTCHA, rate limiting) — é uma escolha de design da resposta, não de
  proteção ativa.
- **Consequências:** um usuário que erra o próprio email ao se cadastrar ou
  ao pedir redefinição não recebe nenhum aviso direto disso — só percebe
  que o email nunca chega. Aceito como trade-off padrão desse tipo de fluxo.

### ADR-002 — Confirmação de cadastro e redefinição de senha autenticam automaticamente, sem exigir novo login (atende: RF08, RF13)
- **Contexto:** ao clicar tanto no link de confirmação de cadastro quanto no
  link de redefinição de senha, o Supabase já estabelece uma sessão via
  `exchangeCodeForSession` antes mesmo de qualquer ação seguinte (definir
  nova senha, ou simplesmente confirmar a conta); era preciso decidir se
  essa sessão vira a sessão normal do usuário ao final de cada fluxo, ou se
  é descartada em favor de pedir um novo login. A spec originalmente previa
  (RF08) redirecionar a confirmação de cadastro para `/login`, assumindo que
  a pessoa não estaria autenticada nesse ponto — suposição incorreta,
  corrigida durante a implementação ao constatar que `exchangeCodeForSession`
  não distingue os dois fluxos.
- **Decisão:** em ambos os fluxos, o usuário permanece autenticado após a
  troca do código por sessão e é redirecionado direto para o dashboard —
  cadastro confirmado vai para `/` imediatamente; redefinição de senha vai
  para `/reset-password` (para definir a nova senha) e só então para `/`.
- **Motivo:** é o comportamento nativo do `@supabase/ssr` com PKCE —
  descartar a sessão em qualquer um dos dois casos exigiria um passo extra
  (`signOut` deliberado) sem benefício de segurança adicional, já que quem
  clicou no link já provou controle sobre o email.
- **Consequências:** quem usa um dispositivo compartilhado e esquece de
  fechar a aba após confirmar o cadastro ou redefinir a senha fica com uma
  sessão ativa — mesmo risco que já existe hoje em qualquer login
  bem-sucedido; sem mitigação adicional nesta spec.

### ADR-003 — Troca de senha autenticado não exige a senha atual (atende: RF16)
- **Contexto:** um padrão comum em telas de "trocar senha" é pedir a senha
  atual como confirmação extra, mesmo com uma sessão já autenticada.
- **Decisão:** `/account` pede apenas a nova senha e a confirmação — não
  pede a senha atual.
- **Motivo:** a sessão autenticada via cookie já é a garantia de identidade
  usada em toda mutation do app (mesmo padrão RLS por `user_id`); exigir a
  senha atual adicionaria fricção sem um requisito de segurança que a
  justifique nesta fase, dado que não há ainda conceito de sessões
  múltiplas visíveis/revogáveis pelo usuário.
- **Consequências:** se alguém deixar uma sessão aberta em um dispositivo
  compartilhado, essa pessoa pode trocar a senha sem confirmar a senha
  atual. Aceito como o mesmo nível de risco de qualquer outra mutation do
  app nessa condição — reavaliar se sessões múltiplas/dispositivos
  confiáveis entrarem no roadmap.

### ADR-004 — Nomenclatura das novas rotas em inglês, consistente com `/login` (atende: RF01, RF09, RF11, RF16)
- **Contexto:** a convenção geral do projeto (skill `convencoes`) usa
  português para rotas de domínio/API ligadas a tabelas (`/api/transacoes`,
  `/api/regras`), mas a única rota de autenticação existente hoje é
  `/login`, em inglês.
- **Decisão:** as novas rotas de autenticação seguem o padrão em inglês já
  estabelecido: `/signup`, `/forgot-password`, `/reset-password`,
  `/account`, `/auth/callback`.
- **Motivo:** consistência com `/login` — misturar `/login` (inglês) com
  `/cadastro` (português) no mesmo conjunto de telas de autenticação seria
  mais inconsistente do que divergir pontualmente da convenção geral de
  rotas de domínio, que trata de tabelas de dado financeiro, não de
  autenticação.
- **Consequências:** as rotas de autenticação ficam com uma convenção de
  idioma própria, diferente do restante do app — documentado aqui para não
  ser confundido com um esquecimento em specs futuras.

## Riscos e trade-offs

- **Risco:** o toggle "Confirm email" pode não estar de fato habilitado no
  painel do Supabase, o que quebraria RF07/RF08 silenciosamente (contas
  ativas sem confirmação) → **Mitigação:** verificação explícita no painel
  do Supabase listada como primeiro passo do plano de implementação, antes
  de escrever qualquer código.
- **Risco:** templates de email em inglês (padrão do Supabase) chegariam
  incoerentes com o resto do produto em português, mesmo com o código
  correto → **Mitigação:** customização dos templates é passo explícito do
  plano de implementação, não deixado como responsabilidade implícita.
- **Risco:** cadastro público totalmente aberto aumenta a superfície de
  contas não relacionadas ao produto sendo criadas → **Mitigação aceita:**
  throttling nativo do Supabase e volume esperado baixo (ver PRD ADR-003);
  sem CAPTCHA/rate limiting adicional nesta fase, decisão explícita do
  usuário.
- **Trade-off:** LGPD ainda não foi formalmente reavaliada com a Pâmela
  como segunda usuária real — registrado como questão em aberto no PRD
  (`Restrições → Compliance`), fora do escopo desta spec resolver.

## Critérios de aceitação

- [x] (RF01) QUANDO um visitante envia o cadastro com email, senha e
  confirmação válidos, o sistema DEVE criar a conta e exibir "confirme seu
  email".
- [x] (RF02) SE senha e confirmação não coincidirem, ENTÃO o sistema DEVE
  bloquear o envio, sem chamar o Supabase.
- [x] (RF03) SE a senha tiver menos de 8 caracteres, ENTÃO o sistema DEVE
  bloquear o envio, sem chamar o Supabase.
- [x] (RF05) QUANDO o cadastro é enviado para um email já existente, o
  sistema DEVE exibir a mesma tela "confirme seu email" de um cadastro
  novo.
- [x] (RF07) SE uma conta não confirmada tentar login, ENTÃO o sistema DEVE
  recusar e orientar a confirmar o email.
- [x] (RF08) QUANDO o link de confirmação de cadastro é clicado, o sistema
  DEVE ativar a conta, autenticar e redirecionar para `/`.
- [x] (RF09) QUANDO o formulário de "esqueci minha senha" é enviado, o
  sistema DEVE exibir sempre a mesma mensagem de sucesso, independente de o
  email existir.
- [x] (RF11) QUANDO o link de redefinição é clicado, o sistema DEVE
  estabelecer a sessão de recuperação e exibir o formulário de nova senha.
- [x] (RF12) SE o link de redefinição estiver expirado/inválido, ENTÃO o
  sistema DEVE exibir erro amigável com opção de solicitar novo link.
- [x] (RF13) QUANDO a nova senha é definida com sessão de recuperação
  válida, o sistema DEVE autenticar e redirecionar para `/`.
- [x] (RF15) SE `/reset-password` for acessada sem sessão de recuperação
  válida, ENTÃO o sistema DEVE redirecionar para `/forgot-password`.
- [x] (RF16) QUANDO um usuário autenticado troca a senha em `/account` com
  dados válidos, o sistema DEVE atualizar a senha sem pedir a senha atual.
- [x] (RF18) SE ocorrer falha de rede em qualquer mutation desta spec,
  ENTÃO o sistema DEVE tentar novamente automaticamente até 5 vezes antes
  de exibir o erro.

## Plano de implementação

1. Verificar/habilitar no painel do Supabase Auth: toggle "Confirm email" e
   customizar em pt-BR os templates "Confirm signup" e "Reset password"
   (incluindo a URL de redirecionamento para `/auth/callback`).
2. Estender `lib/schemas/auth.schema.ts` com `SignupInputSchema`,
   `ForgotPasswordInputSchema`, `ResetPasswordInputSchema` e
   `ChangePasswordInputSchema` (senha mínima de 8 caracteres, confirmação
   de senha via `.refine()`).
3. Criar `app/api/auth/signup/route.ts`,
   `app/api/auth/forgot-password/route.ts`,
   `app/api/auth/reset-password/route.ts` e
   `app/api/auth/change-password/route.ts`.
4. Criar `app/auth/callback/route.ts` (`exchangeCodeForSession` +
   redirecionamento condicional).
5. Ajustar `app/api/auth/login/route.ts` para distinguir email não
   confirmado de credencial inválida (RF07).
6. Criar as páginas `app/signup/page.tsx`, `app/forgot-password/page.tsx`,
   `app/reset-password/page.tsx` (com a checagem de sessão de recuperação,
   RF15) e `app/account/page.tsx`, reaproveitando os componentes de UI
   existentes.
7. Adicionar os links "criar conta" e "esqueci minha senha" em
   `src/components/auth/login-form.tsx`, e o link "Conta" no header.
8. Atualizar `PUBLIC_PAGE_ROUTES` em `src/proxy.ts` com as novas rotas
   públicas.
9. Validar manualmente cada critério de aceitação listado acima, incluindo
   o recebimento real dos emails de confirmação e redefinição.

## Skills relacionadas

- `.agents/skills/seguranca/` — cadastro público, verificação de email,
  RLS, mensagens de erro genéricas.
- `.agents/skills/tecnologias/supabase/` — client server vs. browser,
  `@supabase/ssr`, tratamento de `{ data, error }`.
- `.agents/skills/tecnologias/forms/` — schema zod compartilhado entre form
  e Route Handler, `.refine()` para confirmação de senha.
- `.agents/skills/convencoes/` — mensagens de erro em português,
  formatação.
- `.agents/skills/arquitetura/` — Route Handlers em vez de Server Actions.
- `.agents/skills/tecnologias/nextjs/` — comportamento do `proxy.ts` nesta
  versão do Next.js.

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
