# Spec 035 — PWA instalável e app adaptado ao celular

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia.

| Campo | Valor |
|-------|-------|
| ID | 035 |
| Slug | `pwa-mobile` |
| Status | Bloqueada |
| Criada em | 2026-10-14 |
| Atualizada em | 2026-10-14 |
| Responsável | Usuário (dono do produto) |

## Objetivo

Tornar o Guardadinho um PWA instalável no celular e adaptar todas as telas ao uso
mobile — menu alcançável com o polegar, listas legíveis sem rolar de lado e
formulários confortáveis em tela pequena — cumprindo o que o PRD já previa ("PWA de
gestão financeira pessoal", "o PWA cobre o uso mobile", Serwist como stack).

## Contexto

- O PRD define o produto como PWA (Objetivo; Fora do escopo: "App mobile nativo (o PWA
  cobre o uso mobile)"; Stack: "PWA: Serwist") e a skill `tecnologias/pwa-serwist`
  define as regras — mas **nada de PWA existe**: sem `@serwist/next`, sem
  `src/app/sw.ts`, sem manifest, sem ícones PNG, sem `viewport`/`themeColor` em
  `src/app/layout.tsx`.
- Abaixo de 980px o menu é uma barra horizontal rolável que não fica fixa (ADR-051,
  spec 011 ADR-004) — itens fora da tela e longe do polegar.
- Problemas recorrentes: tabelas de 6–9 colunas com rolagem lateral (spec 011 RNF04);
  cabeçalhos com vários botões sem quebra (Transações, Projeções, Simulador); grades de
  formulário `grid-cols-2` sem prefixo responsivo; botões de ícone com ~32px; campos
  `text-sm` (14px) que fazem o iOS dar zoom; diálogo nativo com `100vh` e rodapé não
  fixo; telas de autenticação sem logo no mobile; nenhum tratamento de safe area.
- `src/components/ui/sheet.tsx` existe sem uso; `src/proxy.ts` hoje redirecionaria
  `sw.js`/manifest para `/login` quando não há sessão.

## Escopo

**Dentro do escopo**
- PWA via Serwist: manifest, ícones, service worker com cache só do shell, página
  offline, atualização automática, metadados de viewport/Apple.
- Liberação no `proxy.ts` dos arquivos públicos do PWA.
- Navegação mobile (< 980px): barra inferior fixa com 4 atalhos + "Mais" (folha com o
  restante) e barra superior com a marca; safe areas.
- Tabelas como lista de cards abaixo de 980px (todas, inclusive dashboard, Arquivo e
  Compras).
- Diálogos como folha inferior no mobile, com rolagem interna e rodapé fixo.
- Ajustes gerais de todas as telas (incluindo as de feature flag e autenticação):
  grades em 1 coluna, cabeçalhos que quebram linha, alvos de toque ≥ 44px, campos com
  16px no mobile, logo nas telas de login, eixos de gráfico legíveis.

**Fora do escopo**
- Leitura ou edição offline e sincronização; cache de qualquer dado financeiro.
- Notificações push (PRD → Fora do escopo).
- Banner/botão próprio de instalação (só o convite nativo do navegador).
- App nativo, modo escuro.
- Alterar o layout desktop (≥ 980px) além do necessário para componentes compartilhados.
- Qualquer mudança de funcionalidade, regra de negócio, API ou banco.

## Histórias de usuário

- **HU01** — Como usuário, quero instalar o Guardadinho na tela inicial do celular,
  para abri-lo como um app.
- **HU02** — Como usuário, quero navegar pelas telas principais com o polegar, para
  usar o app com uma mão.
- **HU03** — Como usuário, quero ver minhas listas (transações, dívidas, contas,
  fontes) sem rolar para o lado, para ler tudo de relance.
- **HU04** — Como usuário, quero preencher formulários confortavelmente no celular,
  para cadastrar e confirmar pagamentos em qualquer lugar.
- **HU05** — Como usuário, quero uma mensagem clara quando estiver sem internet, para
  entender por que o app não carrega dados.
- **HU06** — Como usuário, quero receber versões novas sem fazer nada, para estar
  sempre atualizado.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário autenticado (celular) | Instala e usa o app em tela < 980px |
| Usuário não autenticado | Acessa login/cadastro no celular; o navegador baixa manifest e service worker |
| Navegador (Chrome Android / Safari iOS) | Oferece instalação e executa o service worker |

## Requisitos Funcionais (EARS)

### PWA

- **RF01** (HU01) — O sistema DEVE publicar um manifest com nome "Guardadinho", nome
  curto, `start_url` "/", `display` "standalone", `theme_color` #14301f,
  `background_color` #f6f7f3 e ícones PNG 192×192, 512×512 e 512×512 maskable.
  _(ubíquo)_
- **RF02** (HU01) — O sistema DEVE declarar ícone apple-touch (180×180), cor de tema e
  modo web-app para iOS nos metadados da página. _(ubíquo)_
- **RF03** (HU01) — O sistema DEVE servir o manifest, o service worker, os ícones e a
  página offline sem exigir sessão. _(ubíquo)_
- **RF04** (HU05) — SE o app for aberto ou navegado sem conexão, ENTÃO o sistema DEVE
  exibir a página offline com o texto "Sem conexão" e um botão "Tentar novamente".
  _(indesejado)_
- **RF05** (HU05) — O sistema NÃO DEVE armazenar em cache respostas de `/api/*` nem
  páginas com dados financeiros; o cache se limita a assets estáticos e à página
  offline. _(ubíquo)_
- **RF06** (HU06) — QUANDO uma nova versão do service worker estiver disponível, o
  sistema DEVE ativá-la automaticamente na próxima abertura do app, sem aviso ao
  usuário. _(evento)_

### Navegação mobile

- **RF07** (HU02) — ENQUANTO a largura da tela for menor que 980px, o sistema DEVE
  exibir uma barra inferior fixa com Dashboard, Transações, Dívidas, Contas
  Recorrentes e "Mais", cada item com ícone e rótulo, destacando o item da rota atual.
  _(estado)_
- **RF08** (HU02) — QUANDO o usuário tocar em "Mais", o sistema DEVE abrir uma folha
  inferior com Categorias, Fontes de Renda, Arquivo, as features ligadas por flag
  (spec 032), Conta e Sair. _(evento)_
- **RF09** (HU02) — QUANDO o usuário escolher um item na folha "Mais", o sistema DEVE
  navegar e fechar a folha; "Mais" DEVE aparecer destacado quando a rota atual for um
  de seus itens. _(evento)_
- **RF10** (HU02) — ENQUANTO a largura for menor que 980px, o sistema DEVE exibir uma
  barra superior com logo e nome do app e ocultar o menu lateral/horizontal atual.
  _(estado)_
- **RF11** (HU02) — O sistema DEVE respeitar as áreas seguras do aparelho (notch e
  indicador inicial) nas barras superior e inferior e garantir que o conteúdo não
  fique escondido atrás da barra inferior. _(ubíquo)_
- **RF12** (HU02) — ENQUANTO a largura for 980px ou mais, o sistema DEVE manter o menu
  lateral atual. _(estado)_

### Listas e tabelas

- **RF13** (HU03) — ENQUANTO a largura for menor que 980px, o sistema DEVE exibir cada
  tabela (transações, projeções, contas recorrentes, fontes de renda, dívidas,
  arquivo, compras, histórico e dívidas do dashboard) como lista de cards, cada card
  com o título da linha, os valores principais e as ações da linha. _(estado)_
- **RF14** (HU03) — O sistema DEVE manter, nos cards, as mesmas ações disponíveis na
  tabela (editar, confirmar, excluir, quitar, ativar/reativar, selecionar). _(ubíquo)_
- **RF15** (HU03) — O sistema NÃO DEVE gerar rolagem horizontal da página em telas de
  360px de largura ou mais. _(ubíquo)_

### Formulários e diálogos

- **RF16** (HU04) — ENQUANTO a largura for menor que 980px, o sistema DEVE abrir os
  diálogos como folha inferior com altura máxima da área visível, conteúdo com
  rolagem interna e botões de ação fixos no rodapé. _(estado)_
- **RF17** (HU04) — O sistema DEVE exibir campos de formulário em uma coluna abaixo de
  980px. _(ubíquo)_
- **RF18** (HU04) — O sistema DEVE usar fonte de pelo menos 16px nos campos de
  formulário abaixo de 980px, evitando o zoom automático do iOS. _(ubíquo)_
- **RF19** (HU02..HU04) — O sistema DEVE oferecer área de toque de pelo menos 44×44px
  em todo elemento interativo abaixo de 980px (botões de ícone, switches, checkboxes,
  itens de menu, cabeçalhos de ordenação). _(ubíquo)_
- **RF20** (HU04) — QUANDO o cabeçalho de uma página tiver ações que não caibam na
  largura, o sistema DEVE quebrá-las em linhas sem ultrapassar a tela. _(evento)_
- **RF21** (HU01) — ENQUANTO a largura for menor que 980px, as telas de autenticação
  DEVEM exibir o logo do app acima do formulário. _(estado)_
- **RF22** (HU03) — Os gráficos DEVEM caber na largura da tela, com rótulos de eixo
  sem sobreposição em 360px. _(ubíquo)_

## Requisitos Não-Funcionais

- **RNF01** — Sem rolagem horizontal de página em 360px, 390px e 768px de largura em
  todas as rotas.
- **RNF02** — Chrome Android DEVE reconhecer o app como instalável (critérios de
  instalabilidade do Lighthouse aprovados quando o usuário pedir a auditoria).
- **RNF03** — Service worker segue a skill `pwa-serwist`: `@serwist/next`, entrada
  `src/app/sw.ts`, nunca `next-pwa`; `/api/*` sempre NetworkOnly.
- **RNF04** — Nenhum dado financeiro persistido no aparelho pelo PWA (LGPD/segurança —
  só assets estáticos e página offline em cache).
- **RNF05** — Layout desktop (≥ 980px) sem regressão visual nas rotas existentes.
- **RNF06** — Mesmo breakpoint customizado `min-[980px]` (ADR-051); sem novos
  breakpoints para a troca mobile/desktop.
- **RNF07** — Herda as restrições do PRD (free tier Vercel, sem dependências pagas).

## Design técnico

### PWA

- Dependência `@serwist/next` (+ `serwist`); `next.config.ts` envolvido com o plugin
  (desabilitado em desenvolvimento); entrada `src/app/sw.ts` com precache dos assets
  do build, `NetworkOnly` para `/api/*` e navegações, e fallback de navegação para
  `/offline`; `skipWaiting`/`clientsClaim` para ativação na próxima abertura (RF06).
- Manifest via `src/app/manifest.ts` (rota `/manifest.webmanifest`) com os valores de
  RF01. Ícones PNG gerados uma vez a partir de `public/guardadinho-icon.svg` e
  versionados em `public/icons/` (192, 512, 512 maskable com margem de segurança,
  apple-touch 180).
- `src/app/layout.tsx`: export `viewport` (`themeColor`, `viewportFit: "cover"`,
  `width=device-width`) e `metadata.appleWebApp`/`icons.apple`.
- Página `src/app/offline/page.tsx` estática, sem dados.
- `src/proxy.ts`: matcher/listas públicas passam a incluir `/sw.js`,
  `/manifest.webmanifest`, `/icons/*` e `/offline` (RF03).

### Navegação

- `src/components/layout/sidebar.tsx` passa a ser só desktop (`hidden
  min-[980px]:flex`); novos componentes `mobile-top-bar` e `mobile-bottom-nav` (só
  < 980px), reaproveitando `NAV_PRINCIPAL`, `FEATURES` e `isActive` (extraídos para um
  módulo compartilhado de navegação). A folha "Mais" usa o `Sheet` existente (lado
  inferior) ou o diálogo-folha de RF16.
- `(dashboard)/layout.tsx`: padding inferior do `main` = altura da barra +
  `env(safe-area-inset-bottom)`; barras com `env(safe-area-inset-*)`.

### Tabelas → cards

- Cada tabela ganha uma renderização em cards abaixo de 980px a partir das mesmas
  linhas (TanStack `table.getRowModel()` ou o array já usado), com a tabela atual
  `hidden min-[980px]:block`. Um componente base de card de lista (título, linhas
  rótulo/valor, área de ações) evita duplicação de estilo.

### Diálogos e formulários

- `src/components/ui/dialog.tsx`: abaixo de 980px, ancorado embaixo (`mt-auto`,
  largura total, cantos superiores arredondados), `max-h-[100dvh]` com `dvh` no lugar
  de `vh`, corpo rolável e `DialogFooter` fixo no rodapé; desktop inalterado.
- `Input`/`Select`/`CurrencyInput`: `text-base min-[980px]:text-sm`.
- Grades `grid-cols-2` dos formulários → `grid-cols-1 min-[980px]:grid-cols-2`.
- Botões de ícone/switch/checkbox: área de toque ≥ 44px (padding ou pseudo-elemento).
- Cabeçalhos de página com ações: `flex-wrap`.
- `auth-layout.tsx`: logo visível < 980px.
- Gráficos: `interval`/`minTickGap` nos eixos X; alturas mantidas.

### Contratos (API / dados)

Nenhuma mudança de API ou banco. Novos recursos públicos estáticos:

```json
// GET /manifest.webmanifest
{
  "name": "Guardadinho",
  "short_name": "Guardadinho",
  "start_url": "/",
  "display": "standalone",
  "theme_color": "#14301f",
  "background_color": "#f6f7f3",
  "icons": [
    { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png" },
    { "src": "/icons/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ]
}
```

### Integrações externas

Nenhuma (Serwist é biblioteca local; sem push, sem serviço de terceiros).

## Dependências

- Spec 032 (estrutura de menu e feature flags) — concluída.
- Spec 011 / ADR-051 (breakpoint 980px e barra horizontal — revistos aqui).
- Spec 002 (Sheet criado para o PWA, sem uso).
- Independe da spec 034.

## Decisões técnicas (ADRs)

### ADR-001 — Barra inferior com "Mais" no mobile, revisando ADR-051 (atende: RF07–RF12)
- **Contexto:** a barra horizontal rolável esconde itens e fica longe do polegar.
- **Decisão:** abaixo de 980px, barra inferior fixa com 4 atalhos (Dashboard,
  Transações, Dívidas, Contas Recorrentes) + "Mais" em folha; barra superior com a
  marca.
- **Motivo:** padrão iOS/Android, alcance do polegar, todos os itens a ≤ 2 toques.
  Descartadas: menu hambúrguer (itens escondidos, alcance ruim); barra com botão "+"
  central (sem ação primária única no app).
- **Consequências:** ADR-051 passa a valer só para o breakpoint, não para o formato do
  menu.

### ADR-002 — Serwist com cache só do shell e `/api` sempre pela rede (atende: RF04–RF06)
- **Contexto:** PRD define Serwist; dado financeiro não deve ficar no aparelho.
- **Decisão:** precache de assets estáticos + página offline; `NetworkOnly` para API e
  navegações; ativação na próxima abertura.
- **Motivo:** instalável e rápido sem risco de dado desatualizado/exposto. Descartadas:
  leitura offline com cache de API (dado financeiro no aparelho, risco de valor
  antigo); offline com sincronização (complexidade sem requisito).
- **Consequências:** sem internet o app não mostra dados.

### ADR-003 — Tabelas viram cards abaixo de 980px, substituindo a RNF04 da spec 011 (atende: RF13–RF15)
- **Contexto:** tabelas de até 9 colunas com rolagem lateral são ilegíveis no celular.
- **Decisão:** renderização em cards no mobile a partir das mesmas linhas; tabela
  intacta no desktop.
- **Motivo:** leitura de relance e ações por toque. Descartada: manter rolagem
  horizontal.
- **Consequências:** duas renderizações por tabela para manter em sincronia.

### ADR-004 — Diálogo nativo vira folha inferior no mobile (atende: RF16)
- **Contexto:** 9 diálogos usam o `<dialog>` nativo com `100vh` e rodapé que rola.
- **Decisão:** ajustar o componente `Dialog` compartilhado (posição, `dvh`, rodapé
  fixo) abaixo de 980px, sem trocar de biblioteca.
- **Motivo:** uma mudança cobre todos os formulários. Descartadas: modal centralizado
  só redimensionado (teclado cobre botões); nova lib de bottom sheet (dependência sem
  necessidade).
- **Consequências:** `DialogFooter` precisa ficar fora da área rolável em todos os
  diálogos.

### ADR-005 — Ícones PNG gerados do SVG existente e versionados (atende: RF01, RF02)
- **Contexto:** só existem ícones SVG; manifest/iOS exigem PNG.
- **Decisão:** gerar uma vez os PNG (192, 512, maskable, apple-touch 180) a partir de
  `guardadinho-icon.svg` e versioná-los em `public/icons/`.
- **Motivo:** sem etapa de build extra. Descartadas: gerar no build (dependência e
  tempo de build); só SVG (iOS não aceita).
- **Consequências:** mudar o logo exige regerar os PNG.

## Riscos e trade-offs

- `proxy.ts` redirecionando `sw.js`/manifest para `/login` quebra a instalação →
  RF03 + critério específico.
- Service worker em cache pode servir versão antiga após deploy → `skipWaiting` +
  `clientsClaim` (RF06) e precache versionado pelo build.
- Duplicação tabela/cards pode divergir em ações → RF14 + critério por tela.
- iOS tem suporte parcial a PWA (sem prompt de instalação) → aceito; "Adicionar à Tela
  de Início" funciona com o manifest e o apple-touch-icon.
- Service worker desabilitado em desenvolvimento → validar instalação/offline em build
  de produção (Vercel preview).

## Critérios de aceitação

- [ ] (RF01, RF03, RNF02) `GET /manifest.webmanifest` sem sessão retorna o manifest com
  os valores de RF01, e o Chrome Android oferece "Instalar app".
- [ ] (RF02) No Safari iOS, "Adicionar à Tela de Início" usa o ícone apple-touch e abre
  sem barra do navegador.
- [ ] (RF03) Sem sessão, `/sw.js` e `/icons/icon-192.png` respondem 200 (não redirecionam
  para `/login`).
- [ ] (RF04) Com o app instalado e o modo avião ligado, abrir o app mostra "Sem conexão"
  e "Tentar novamente".
- [ ] (RF05, RNF04) Na aba Application/Cache Storage, nenhuma entrada de `/api/*` ou
  página com dados aparece após navegar pelo app.
- [ ] (RF06) Após um novo deploy, fechar e reabrir o app carrega a versão nova sem aviso.
- [ ] (RF07, RF10, RF12) Em 390px: barra superior com logo e barra inferior com os 4
  atalhos + "Mais"; em 1280px: menu lateral atual, sem as barras mobile.
- [ ] (RF08, RF09) Tocar em "Mais" abre a folha com Categorias, Fontes de Renda,
  Arquivo, features ligadas, Conta e Sair; escolher Categorias navega, fecha a folha e
  destaca "Mais".
- [ ] (RF11) Num iPhone com notch, as barras não ficam sob o notch/indicador e o último
  item das listas não fica escondido atrás da barra inferior.
- [ ] (RF13, RF14) Em 390px, Transações, Projeções, Contas Recorrentes, Fontes de Renda,
  Dívidas, Arquivo, Compras e os quadros do dashboard aparecem como cards, com as
  mesmas ações da tabela funcionando.
- [ ] (RF15, RNF01) Nenhuma rota tem rolagem horizontal de página em 360px.
- [ ] (RF16) Em 390px, abrir "Nova dívida" mostra uma folha inferior; com o teclado
  aberto, os botões Cancelar/Salvar continuam visíveis.
- [ ] (RF17, RF18) Em 390px, os formulários têm uma coluna e tocar num campo no iPhone
  não dá zoom.
- [ ] (RF19) Botões de ícone, switches e checkboxes medem ao menos 44×44px de área de
  toque em 390px.
- [ ] (RF20) O cabeçalho de Transações em 360px quebra os três botões em linhas, sem
  vazar.
- [ ] (RF21) `/login` em 390px mostra o logo acima do formulário.
- [ ] (RF22) O gráfico de evolução da sobra em 360px tem rótulos do eixo X sem
  sobreposição.
- [ ] (RNF05) Em 1280px, Dashboard, Transações e Dívidas ficam visualmente iguais ao
  estado anterior.
- [ ] `npm run lint` e `npm run typecheck` passam.

## Plano de implementação

1. Instalar `@serwist/next`/`serwist`; configurar `next.config.ts`, `src/app/sw.ts`,
   `src/app/manifest.ts`, página `/offline`, metadados `viewport`/Apple.
2. Gerar e versionar os ícones PNG; liberar rotas públicas do PWA no `proxy.ts`.
3. Extrair o modelo de navegação compartilhado; criar barra superior e inferior mobile
   com folha "Mais"; sidebar só desktop; safe areas no layout.
4. Ajustar `Dialog` (folha inferior, `dvh`, rodapé fixo) e campos (16px mobile).
5. Componente base de card de lista; versão em cards de cada tabela.
6. Passar por todas as rotas: grades de 1 coluna, cabeçalhos com quebra, alvos de toque,
   logo no auth, eixos dos gráficos.
7. Validar critérios em 360/390/768/1280px e num build de produção; lint + typecheck.

## Skills relacionadas

- `.agents/skills/tecnologias/pwa-serwist/` — regras de Serwist, manifest e cache.
- `.agents/skills/tecnologias/nextjs/` — `manifest.ts`, `viewport`, `proxy.ts` do Next 16.
- `.agents/skills/arquitetura/` — onde ficam componentes de layout e navegação.
- `.agents/skills/tecnologias/tanstack/` — renderização em cards a partir do row model.
- `.agents/skills/tecnologias/recharts/` — ajuste de eixos nos gráficos.
- `.agents/skills/tecnologias/forms/` — campos e grades dos formulários.
- `.agents/skills/seguranca/` — nada de dado financeiro em cache; rotas públicas mínimas.
- `.agents/skills/convencoes/` — textos pt-BR, nomes de arquivo kebab-case.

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
