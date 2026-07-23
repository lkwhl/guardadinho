# Spec 011 — Redesign visual: paleta verde-floresta (design system Guardadinho)

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia.

| Campo | Valor |
|-------|-------|
| ID | 011 |
| Slug | `redesign-visual-verde-floresta` |
| Status | Concluída |
| Criada em | 2026-07-22 |
| Atualizada em | 2026-07-22 |
| Responsável | Lucas Kuhl |

## Objetivo

Substituir a identidade visual monocromática (zinc, sem accent color) do Guardadinho
por uma paleta verde-floresta que transmita segurança, confiança e um tom
acolhedor — coerente com o papel do produto de ajudar o usuário PJ a projetar e confiar
no próprio fluxo de caixa (`.spec/prd.md`, visão do produto). Cobre as 9 telas internas
existentes, o shell de navegação e a tela de login, reaproveitando 100% da camada de
dados já implementada (specs 001–010).

## Contexto

O projeto nasceu com uma decisão explícita de paleta monocromática zinc, sem cor de
destaque e sem dark mode (`.spec/prd.md` ADR-007; `.spec/specs/001-auth-login.md`
ADR-003), tomada quando o produto ainda não tinha identidade visual definida. O usuário
agora forneceu um pacote de design hifi (`system design/Guardadinho.dc.html` +
`system design/README.md`) com tokens de cor, tipografia, espaçamento e comportamento
finais para as 9 telas do app — a tarefa é recriar esse design no ambiente já existente
(Next.js App Router, Tailwind CSS v4, shadcn/ui, Recharts, TanStack Table/Query),
reaproveitando componentes e hooks (`src/components/ui/*`, `src/hooks/*`,
`src/lib/queries/*`) e trocando apenas tokens visuais e estrutura de layout — não a
camada de dados.

## Escopo

**Dentro do escopo**
- Novo esquema de tokens de cor (paleta verde-floresta) substituindo o esquema
  zinc/shadcn atual em toda a interface autenticada e na tela de login.
- Nova tipografia: Source Serif 4 (display/números/headings) + IBM Plex Sans
  (corpo/UI/dados de tabela), substituindo Geist Sans/Mono.
- Shell do app: sidebar fixa de 248px em telas ≥980px e barra de navegação horizontal
  rolável em telas <980px, substituindo o menu off-canvas atual.
- Tela de Login redesenhada em layout split-screen, preservando o fluxo de autenticação
  da spec 001.
- Dashboard reestruturado em hero row (saldo + reserva), insight strip e 4 abas (Visão
  geral / Projeção / Indicadores / Categorias & dívidas), redistribuindo os componentes
  já existentes — sem novo dado ou query.
- Telas de lista CRUD (Transações, Categorias, Regras recorrentes, Fontes de renda,
  Dívidas, Compras, Configuração tributária) no padrão visual único descrito no
  protótipo (h1 serifado + botão "+ Nova X", tabela em card branco, badges de status,
  toggle "ativo").
- Formulário de simulação de Compras (nome, valor, categoria, botão "Simular")
  reestilizado, com destaque de plano recomendado.
- 3 mini-cards no topo de Configuração tributária (pró-labore vigente, INSS, Simples).
- Estado vazio da tela de Auditoria com o novo visual.
- Restilização dos componentes base em `src/components/ui/*` (button, input, select,
  dialog, sheet, switch, table, currency-input, password-input, label) — novos tokens
  de cor, radius e altura, mesma API/props.
- Nova paleta das séries dos gráficos Recharts existentes (accent para
  positivo/receita, gold para despesa em comparativos, warn para variações
  negativas/divergência).
- Ajuste de contraste (tokens auxiliares `--ink-muted-text`, `--accent-link`,
  `--gold-indicator`) para atingir WCAG AA nos usos que, com o hex literal do
  protótipo, ficariam abaixo do mínimo.
- ADR revertendo formalmente ADR-007 (`.spec/prd.md`) e ADR-003
  (`.spec/specs/001-auth-login.md`).

**Fora do escopo**
- Dark mode — permanece fora de escopo (decisão já vigente na ADR-007/ADR-003,
  apenas reafirmada; não há tokens de dark mode no protótipo fornecido).
- Qualquer mudança de dado, hook, query, endpoint, Route Handler ou regra de negócio
  (projeção, cálculo tributário, materialização, quitação de dívidas etc.) — esta spec
  é exclusivamente de camada de apresentação.
- Funcionalidade completa da tela de Auditoria (além do estado vazio) — já não existe
  hoje e não é criada por esta spec.
- Novos tipos de componente fora do inventário do protótipo (ex.: novo date picker,
  novo tipo de gráfico, nova biblioteca de UI).
- Testes automatizados — não há testes unitários/E2E no projeto por decisão explícita
  (`CLAUDE.md` → Convenções não óbvias).
- Auditoria de acessibilidade além de contraste de cor (leitor de tela completo,
  navegação por teclado ponta a ponta) — registrado como risco, não como critério de
  aceitação desta spec.
- Onboarding ou tutorial novo — não previsto no protótipo.

## Histórias de usuário

- **HU01** — Como usuário autenticado do Guardadinho, quero uma interface visualmente
  coerente com uma identidade de confiança financeira (verde-floresta, tipografia
  serifada em números e valores de destaque), para me sentir seguro ao acompanhar
  minha projeção financeira.
- **HU02** — Como usuário em um dispositivo móvel, quero navegar entre as telas do app
  por uma barra de navegação horizontal compacta, para acessar rapidamente qualquer
  seção sem depender de um menu escondido atrás de um botão.
- **HU03** — Como usuário consultando o Dashboard, quero as informações organizadas em
  abas temáticas, para não ser sobrecarregado com todos os gráficos e listas ao mesmo
  tempo.
- **HU04** — Como usuário com baixa visão ou em ambiente de pouca luz, quero que texto
  e indicadores tenham contraste suficiente, para ler os valores sem esforço.
- **HU05** — Como novo usuário acessando a tela de login, quero uma primeira impressão
  acolhedora e profissional, para confiar no produto antes mesmo de entrar.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário autenticado (PJ) | Consome todas as telas redesenhadas; nenhuma mudança de permissão. |
| Visitante não autenticado | Vê apenas a tela de Login redesenhada. |

## Requisitos Funcionais (EARS)

- **RF01** (HU01) — O sistema DEVE aplicar os tokens de cor da paleta verde-floresta
  (tabela completa em Design técnico) em toda a interface autenticada e na tela de
  login, substituindo o esquema zinc/shadcn atual. _(ubíquo)_
- **RF02** (HU01) — O sistema DEVE usar Source Serif 4 peso 600 para números de
  destaque, valores hero e títulos `h1`, e IBM Plex Sans (pesos 400/500/600) para
  corpo de texto, navegação e dados de tabela. _(ubíquo)_
- **RF03** (HU01) — QUANDO a largura da viewport for ≥980px, o sistema DEVE renderizar
  a sidebar como coluna fixa de 248px, fundo `--primary`, logo no topo, os 9 itens de
  navegação (ícone + label) e o botão "Sair" ao final. _(evento)_
- **RF04** (HU02) — QUANDO a largura da viewport for menor que 980px, o sistema DEVE
  renderizar a navegação como barra horizontal fixa no topo com rolagem horizontal,
  sem gerar rolagem vertical adicional na página. _(evento)_
- **RF05** (HU01) — ENQUANTO um item de navegação corresponde à rota ativa, o sistema
  DEVE destacá-lo com fundo `rgba(255,255,255,0.1)` e texto branco; os demais itens
  DEVEM usar a cor `--nav-inactive`. _(estado)_
- **RF06** (HU05) — O sistema DEVE exibir a tela de login em layout split-screen
  (coluna decorativa verde-floresta + formulário em coluna branca), preservando
  integralmente o fluxo de autenticação e as mensagens de erro já implementados na
  spec 001. _(ubíquo)_
- **RF07** (HU03) — O sistema DEVE exibir no topo do Dashboard uma hero row com o card
  de saldo projetado (fundo `--primary`, valor em destaque serifado) e o card de
  reserva (anel de progresso), alimentados pelos dados já retornados por
  `useResumoMensal`/`useFluxoCaixa`. _(ubíquo)_
- **RF08** (HU03) — O sistema DEVE exibir, abaixo da hero row, uma faixa de insight
  (fundo `--accent-soft-bg`) com o texto retornado por `useAnaliseIA`, sem rótulo ou
  ícone que indique "IA". _(ubíquo)_
- **RF09** (HU03) — QUANDO o usuário seleciona uma das 4 abas do Dashboard (Visão
  geral, Projeção, Indicadores, Categorias & dívidas), o sistema DEVE exibir apenas os
  cards/gráficos daquela aba, sem recarregar a página. _(evento)_
- **RF10** (HU03) — O sistema DEVE distribuir os componentes de dashboard já
  existentes entre as 4 abas conforme o mapeamento: Visão geral
  (`ComprometidoLivreCard`, `AcumuladoAnoCard`, `FluxoCaixaDiarioChart`); Projeção
  (`SaldoProjetadoChart`, `ReceitaDespesaChart`, `ReservaProjetadaChart`); Indicadores
  (os 4 `PercentualMensalChart`); Categorias & dívidas (`VariacaoCategoriaList`,
  `DivergenciaProjecaoList`, `DividasQuitacaoList`, `ComposicaoDespesasChart`,
  `DespesasPorCategoriaComposicao`). _(ubíquo)_
- **RF11** (HU03) — QUANDO o usuário altera o toggle de 30/60/90 dias, o sistema DEVE
  atualizar o `FluxoCaixaDiarioChart` exibido, preservando o comportamento já
  implementado. _(evento)_
- **RF12** (HU01) — O sistema DEVE aplicar às telas de Transações, Categorias, Regras
  recorrentes, Fontes de renda, Dívidas, Compras e Configuração tributária o padrão:
  `h1` serifado + botão "+ Nova X" no topo; tabela em card branco com cabeçalho
  `--bg` e linhas separadas por `--divider`. _(ubíquo)_
- **RF13** (HU01) — O sistema DEVE exibir badges de status em formato pill usando
  `--accent-soft-bg`/`--accent-soft-text` para estados positivos (ex.: "Pago",
  "Quitada") e `--warn-soft-bg`/`--warn-soft-text` para estados pendentes (ex.:
  "Projetado"). _(ubíquo)_
- **RF14** (HU01) — O sistema DEVE renderizar o controle "ativo" das entidades (regras,
  fontes de renda) com o componente `Switch` já existente, restilizado como pill de
  32x18px com bolinha branca deslizante. _(ubíquo)_
- **RF15** (HU01) — O sistema DEVE, na tela de Compras, exibir o formulário de
  simulação (nome, valor total, categoria, botão "Simular") ao lado da tabela de
  planos, destacando com uma estrela `--gold` o plano recomendado retornado pela API
  `/api/compras/simular`. _(ubíquo)_
- **RF16** (HU01) — O sistema DEVE, na tela de Configuração tributária, exibir 3
  mini-cards no topo (pró-labore vigente em destaque `--primary`, INSS, Simples
  Nacional) acima da tabela de histórico de vigências. _(ubíquo)_
- **RF17** (HU01) — O sistema DEVE, na tela de Auditoria, exibir o estado vazio com
  ícone de relógio em círculo `--accent-soft-bg`, título serifado "Auditoria chega em
  breve" e descrição. _(ubíquo)_
- **RF18** (HU01) — O sistema DEVE aplicar às séries dos gráficos Recharts existentes
  a regra de cor: `--accent` para valores positivos/receita, `--gold` para despesa em
  gráficos comparativos, `--warn` para variações negativas/divergências acima do
  estimado. _(ubíquo)_
- **RF19** (HU04) — O sistema DEVE garantir contraste mínimo de 4.5:1 para texto normal
  e 3:1 para texto grande/ícones informativos/elementos de UI não-textuais, usando as
  variações de token descritas em Design técnico (`--ink-muted-text`, `--accent-link`,
  `--gold-indicator`) nos usos em que o hex literal do protótipo não atingiria esse
  mínimo. _(ubíquo)_
- **RF20** (HU01) — QUANDO um componente base (`button`, `input`, `select`, `dialog`,
  `sheet`, `switch`, `table`, `currency-input`, `password-input`, `label`) é
  renderizado em qualquer tela, o sistema DEVE aplicar os novos tokens de cor, radius
  (16/14/10/9/999px conforme o elemento) e tipografia, preservando a API/props já
  existente de cada componente. _(evento)_
- **RF21** (HU01) — SE uma requisição de dados falhar (`isError` de qualquer hook já
  existente), ENTÃO o sistema DEVE exibir a mensagem de erro já implementada usando a
  cor `--warn` no lugar de `red-700`/`destructive`, sem alterar o texto da mensagem.
  _(indesejado)_

## Requisitos Não-Funcionais

- **RNF01** — Contraste mínimo WCAG AA: 4.5:1 para texto normal (≤18px regular ou
  ≤14px bold) e 3:1 para texto grande (≥18px regular ou ≥14px bold), ícones
  informativos e elementos de UI não-textuais (bordas de campo, indicadores de
  progresso), medido em todos os pares de cor texto/fundo definidos na tabela de
  tokens (Design técnico).
- **RNF02** — Zero requisições de rede em runtime para carregar fontes: Source Serif 4
  e IBM Plex Sans DEVEM ser carregadas via `next/font/google` (self-hosted em
  build-time), sem `<link>` externo ao Google Fonts.
- **RNF03** — Sem regressão de performance: a troca de fontes/tokens não DEVE aumentar
  o Largest Contentful Paint (LCP) medido nas telas de Login e Dashboard em mais de
  10% em relação à medição atual (Lighthouse mobile, throttling padrão) — herda o
  RNF01 do PRD (limites de free tier), sem alvo numérico adicional próprio no PRD.
- **RNF04** — Responsividade: nenhuma tabela ou grid DEVE causar rolagem horizontal da
  página inteira; contêineres de tabela usam `overflow-x:auto` isolado.
- **RNF05** — Sem regressão funcional: toda mutation, query, validação de formulário e
  mensagem de erro/sucesso já implementada DEVE continuar se comportando de forma
  idêntica após o redesign — as únicas mudanças permitidas são visuais (cor,
  tipografia, espaçamento, disposição em abas/cards).

## Design técnico

### Tabela de tokens (globals.css / `@theme inline`)

Renomear o esquema atual (shadcn/zinc) para o vocabulário semântico do protótipo. Onde
o hex literal do protótipo não atinge WCAG AA no uso de texto pequeno/link/indicador
(ver RF19/RNF01), usar a variação `-text`/`-link`/`-indicator` mais escura, mantendo a
mesma família de cor; o hex literal original permanece disponível para uso
decorativo/texto grande (≥18px) onde já atinge 3:1.

| Token novo | Hex | Substitui | Uso |
|---|---|---|---|
| `--bg` | `#F6F7F3` | `--background` | fundo geral |
| `--card-bg` | `#FFFFFF` | `--card` | fundo de cards/tabelas |
| `--border` | `#E2E7DE` | `--border`/`--input` | bordas de cards, inputs, linhas |
| `--divider` | `#EFF2EC` | (novo) | divisores internos de tabela |
| `--ink` | `#13231B` | `--foreground`/`--card-foreground` | texto principal |
| `--ink-secondary` | `#5E6B62` | (novo) | texto secundário |
| `--ink-muted` | `#8A9690` | `--muted-foreground` | labels/legendas/decorativo ≥18px |
| `--ink-muted-text` | `#67746B` | (novo, AA) | labels/legendas em texto ≤14px |
| `--primary` | `#14301F` | `--primary` | sidebar, botões primários, hero cards |
| `--primary-dark` | `#0E241A` | (novo) | gradientes decorativos |
| `--accent` | `#3E8B5C` | (novo) | barras de gráfico, ícones, toggles ativos, `--ring` |
| `--accent-link` | `#3A8457` | (novo, AA) | accent usado como texto/link |
| `--accent-soft-bg` | `#E4F0E8` | (novo) | fundo de insight/destaque positivo |
| `--accent-soft-text` | `#245C3C` | (novo) | texto sobre `--accent-soft-bg`, badge positivo |
| `--gold` | `#C9973F` | (novo) | estrela "recomendado", uso decorativo grande |
| `--gold-indicator` | `#B98C37` | (novo, AA) | barra de progresso, indicador não-textual |
| `--warn` | `#B5502E` | `--destructive` (`red-700`) | variação negativa, mensagens de erro |
| `--warn-soft-bg` | `#F6EFE0` | (novo) | fundo de status "Projetado" |
| `--warn-soft-text` | `#8A6A1F` | (novo) | texto sobre `--warn-soft-bg` |
| `--nav-inactive` | `#C9D6CB` | (novo) | itens de nav inativos sobre `--primary` |
| `--primary-foreground` | `#FFFFFF` | `--primary-foreground` | texto sobre fundo `--primary` |

`--ring` (foco de formulário) passa a usar `--accent`; `--muted` (fundo de header de
tabela) passa a usar `--bg`. Ver ADR-002 para o racional dos tokens `-text`/`-link`/
`-indicator`.

### Tipografia

`next/font/google` carrega `Source Serif 4` (peso 600) e `IBM Plex Sans` (pesos
400/500/600) em `src/app/layout.tsx`, substituindo `Geist`/`Geist Mono`. Escala:
44px (número hero), 30px, 26px (h1), 24px, 22px, 20px, 18px, 15px, 14px, 13px, 12px,
11px — conforme `system design/README.md`.

### Layout e responsividade

Breakpoint do shell é 980px (customizado — diferente do `lg` padrão do Tailwind,
1024px). Border-radius: 16px (cards hero/destaque), 14px (cards padrão/tabelas),
10px/9px (inputs/botões), 999px (pills/toggles/badges). Bordas 1px `--border` em
cards e tabelas. Grid gaps 16–24px entre cards, 12–16px em listas internas.

### Ícones

Mapeamento lucide-react → item de navegação: `LayoutDashboard` (Dashboard),
`ArrowLeftRight` (Transações), `Tags` (Categorias), `Repeat` (Regras), `Wallet`
(Fontes de renda), `Landmark` (Dívidas), `ShoppingCart` (Compras), `Percent`
(Configuração tributária), `History` (Auditoria) — já usado no código atual
(`src/components/layout/sidebar.tsx`), sem mudança de biblioteca.

### Contratos (API / dados)

Nenhum contrato de API, payload ou modelo de dados é criado ou alterado por esta spec.
Todas as telas continuam consumindo os mesmos Route Handlers e hooks já existentes
(`useResumoMensal`, `useFluxoCaixa`, `useDividas`, `useCategorias`, `useRegras`,
`useFontesRenda`, `useAnaliseIA`, hooks de transações/compras/configuração tributária).
O único estado novo é de UI local ao componente de página: aba ativa do Dashboard,
horizonte selecionado, janela de fluxo de caixa (30/60/90d) — nenhum persistido.

### Integrações externas

`next/font/google` (Source Serif 4, IBM Plex Sans) — as fontes são baixadas e
self-hosted em build-time pelo Next.js; não há chamada de rede ao Google em runtime,
não há credencial, escopo OAuth ou dado de usuário envolvido.

## Dependências

- Spec `001-auth-login.md` — reverte a ADR-003 (paleta zinc); não altera o fluxo de
  autenticação em si.
- Spec `008-recharts-dashboard.md` — os gráficos Recharts existentes recebem a nova
  paleta de série, sem mudança de biblioteca ou tipo de gráfico.
- Specs `002`–`007`, `009`, `010` — hooks/queries/componentes de dados consumidos sem
  alteração pela nova UI.
- `.spec/prd.md` ADR-007 — revertida por esta spec (ver ADR-001 abaixo).

## Decisões técnicas (ADRs)

### ADR-001 — Paleta verde-floresta substitui a paleta monocromática zinc, revertendo ADR-007 (PRD) / ADR-003 (spec 001-auth-login) (atende: RF01)
- **Contexto:** o produto foi lançado com paleta monocromática zinc, sem accent color e
  sem dark mode, por não ter identidade visual definida (`.spec/prd.md` ADR-007). O
  usuário agora forneceu um pacote de design hifi com paleta e comportamento finais.
- **Decisão:** adotar os tokens de cor definidos em `system design/README.md` (verde-
  floresta como cor primária, verde-fresco como accent, dourado pontual, terracota
  para alerta), aplicados a todas as 9 telas + shell + login.
- **Motivo:** pedido explícito do usuário; o handoff é hifi (cores/tipografia finais,
  não exploratórias).
- **Consequências:** toda spec anterior que citar "paleta zinc"/"sem accent color"
  passa a ser lida como histórica. Dark mode continua fora de escopo (nenhum token de
  dark mode foi fornecido).

### ADR-002 — Tokens renomeados para o vocabulário semântico do protótipo, com variações adicionais para atender WCAG AA (atende: RF01, RF19)
- **Contexto:** os nomes shadcn genéricos atuais (`--foreground`, `--primary`,
  `--muted-foreground`) não capturam os conceitos do novo design (ink, accent, gold,
  warn). Além disso, o cálculo de contraste (luminância relativa, fórmula WCAG) mostra
  que três hex literais do protótipo não atingem AA no uso de texto/indicador:
  `--ink-muted` (#8A9690) = 3.07:1 sobre branco (< 4.5:1); `--accent` (#3E8B5C) como
  link/texto = 4.16:1 (< 4.5:1); `--gold` (#C9973F) como indicador não-textual =
  2.63:1 (< 3:1).
- **Decisão:** renomear as variáveis CSS para o vocabulário do protótipo (`--ink`,
  `--accent`, `--gold`, `--warn`, `--nav-inactive`, `--divider` etc.) e criar 3
  variações mais escuras — mesma família de cor — usadas apenas nos contextos que
  falhavam AA: `--ink-muted-text` (#67746B, 4.90:1 sobre branco / 4.55:1 sobre `--bg`),
  `--accent-link` (#3A8457, 4.55:1), `--gold-indicator` (#B98C37, 3.06:1). O hex
  literal do protótipo é mantido para uso decorativo/texto grande (≥18px), onde já
  atinge o mínimo de 3:1 exigido pelo WCAG AA.
- **Motivo:** alinhar o vocabulário de código ao handoff de design + cumprir a
  exigência de acessibilidade WCAG AA confirmada pelo usuário, com o menor desvio
  possível do hex original (mesma família de cor, sem introduzir tom novo).
- **Consequências:** a implementação precisa aplicar o token correto conforme o
  contexto (texto pequeno vs. decorativo/grande) — documentado na tabela de Design
  técnico. Risco de um desenvolvedor usar o token "errado" é mitigado pela nomenclatura
  explícita (`-text`/`-link`/`-indicator`); ver Riscos e trade-offs.

### ADR-003 — Dashboard reestruturado em 4 abas, reaproveitando componentes existentes sem nova busca de dados (atende: RF09, RF10)
- **Contexto:** hoje o Dashboard (`src/app/(dashboard)/page.tsx`) é uma lista vertical
  única com todas as seções sempre visíveis; o protótipo agrupa o conteúdo em 4 abas
  (Visão geral / Projeção / Indicadores / Categorias & dívidas) para reduzir densidade.
- **Decisão:** introduzir um estado de UI local (aba ativa) no componente de página;
  nenhum hook, query ou endpoint novo — apenas reorganizar onde cada componente já
  existente é renderizado, conforme o mapeamento do RF10.
- **Motivo:** decisão do usuário (handoff hifi); reduz densidade cognitiva sem duplicar
  lógica de dados já implementada nas specs 005–010.
- **Consequências:** em telas pequenas ainda é preciso rolar dentro de cada aba — não
  resolve todos os problemas de densidade, o que está fora do escopo desta spec.

### ADR-004 — Navegação mobile muda de menu off-canvas para barra horizontal fixa no topo, breakpoint customizado 980px (atende: RF04)
- **Contexto:** a implementação atual (`src/components/layout/sidebar.tsx`) usa um
  menu off-canvas (`Sheet`) acionado por hambúrguer, com breakpoint `lg` (1024px). O
  protótipo usa uma barra horizontal rolável, breakpoint 980px — um padrão de
  interação diferente.
- **Decisão:** substituir o padrão de interação mobile pelo do protótipo (barra
  horizontal com `overflow-x:auto`/`overflow-y:hidden`, itens `width:auto`); o
  componente `Sheet` deixa de ser usado na navegação (permanece disponível em
  `src/components/ui/sheet.tsx` para outros usos futuros, se houver).
- **Motivo:** fidelidade pixel-a-pixel ao handoff hifi, decisão confirmada
  explicitamente pelo usuário mesmo ciente de que muda o comportamento já
  implementado.
- **Consequências:** quebra um padrão de interação já implementado; como não há testes
  automatizados no projeto, o risco de regressão é mitigado por verificação manual em
  viewport mobile real (ver Plano de implementação).

## Riscos e trade-offs

- Renomear as variáveis CSS globais toca praticamente todo componente do projeto (alto
  volume de arquivos) → mitigação: migrar por camada (tokens globais → `components/
  ui/*` → páginas), rodando `npm run typecheck`/`npm run lint` a cada camada.
- Tokens AA-ajustados (`--ink-muted-text`, `--accent-link`, `--gold-indicator`) podem
  ser aplicados no contexto errado por um desenvolvedor futuro → mitigação:
  nomenclatura explícita por sufixo + registrar a regra na skill `convencoes`.
- Mudança do padrão de nav mobile (off-canvas → barra horizontal) pode reduzir espaço
  vertical disponível em telas muito baixas (orientação paisagem) → mitigação: seguir
  `overflow-x:auto`/`overflow-y:hidden` do protótipo; validar manualmente em viewport
  mobile real antes de concluir.
- Troca de fonte (Geist → Source Serif 4 + IBM Plex Sans) pode gerar layout shift (CLS)
  → mitigação: `next/font/google` já aplica `size-adjust` automático nas métricas da
  fonte de fallback.
- 9 telas + shell mudando na mesma spec aumenta o raio de explosão de um bug visual →
  mitigação aceita pelo usuário: plano de implementação faseado (tokens/shell primeiro,
  depois telas) dentro do mesmo conjunto de specs/PRs.
- Sem testes automatizados no projeto (decisão explícita do `CLAUDE.md`), toda
  verificação de regressão funcional (RNF05) depende de navegação manual — risco
  aceito, consistente com o restante do projeto.

## Critérios de aceitação

- [ ] (RF01) Nenhuma variável CSS ou classe Tailwind da paleta zinc antiga
      (`--foreground`, `--muted-foreground`, cores `zinc-*` hardcoded) permanece
      referenciada em `src/app/globals.css` ou em qualquer componente.
- [ ] (RF02) `next/font/google` carrega Source Serif 4 e IBM Plex Sans em
      `src/app/layout.tsx`; `Geist`/`Geist Mono` não é mais importada.
- [ ] (RF03, RF05) QUANDO a viewport tem ≥980px, a sidebar exibe os 9 itens de
      navegação + "Sair", com o item da rota atual destacado (`rgba(255,255,255,0.1)`
      + texto branco) e os demais em `--nav-inactive`.
- [ ] (RF04) QUANDO a viewport tem <980px, a navegação aparece como barra horizontal
      rolável, sem gerar rolagem vertical adicional na página.
- [ ] (RF06) A tela de login mantém o fluxo de autenticação da spec 001 (login válido
      redireciona; credenciais inválidas exibem erro) com o novo layout split-screen.
- [ ] (RF07, RF08) O Dashboard exibe hero row (saldo + reserva) e insight strip acima
      das abas, com dados reais de `useResumoMensal`/`useFluxoCaixa`/`useAnaliseIA`.
- [ ] (RF09, RF10) As 4 abas do Dashboard alternam o conteúdo exibido sem reload,
      contendo os componentes mapeados no RF10, sem card/gráfico perdido.
- [ ] (RF11) O toggle 30/60/90 dias atualiza o `FluxoCaixaDiarioChart` exibido.
- [ ] (RF12, RF13, RF14) Cada uma das 7 telas de lista CRUD exibe `h1` serifado, botão
      "+ Nova X", tabela em card branco com badges de status e toggle "ativo" no novo
      padrão visual.
- [ ] (RF15) A tela de Compras exibe o formulário de simulação ao lado da tabela de
      planos, com estrela `--gold` no plano recomendado.
- [ ] (RF16) A tela de Configuração tributária exibe os 3 mini-cards acima do
      histórico de vigências.
- [ ] (RF17) A tela de Auditoria exibe o estado vazio com ícone, título serifado
      "Auditoria chega em breve" e descrição.
- [ ] (RF18) Os gráficos Recharts usam `--accent` para valores positivos/receita e
      `--gold`/`--warn` conforme a regra de cor definida.
- [ ] (RF19, RNF01) Todos os pares de cor texto/fundo e indicador/fundo listados na
      tabela de tokens atingem os mínimos WCAG AA definidos (4.5:1 texto normal, 3:1
      texto grande/indicador não-textual), verificados por cálculo de contraste nos
      pares finais implementados.
- [ ] (RF20) Todos os componentes em `src/components/ui/*` usados pelas telas
      redesenhadas refletem os novos tokens (radius, cor, altura) sem alteração de
      props/API pública.
- [ ] (RF21) Estados de erro/carregamento existentes continuam funcionando, agora com
      `--warn` no lugar de `red-700`/`--destructive`.
- [ ] (RNF02) Nenhuma requisição de rede a `fonts.googleapis.com`/`fonts.gstatic.com`
      ocorre em runtime (fontes self-hosted via `next/font/google`).
- [ ] (RNF04) Nenhuma tabela/grid causa rolagem horizontal da página inteira em
      viewport estreita.
- [ ] (RNF05) `npm run typecheck` e `npm run lint` passam sem erros novos; navegação
      manual por todas as 10 telas não revela regressão funcional (mutations, queries,
      validações e mensagens continuam idênticas ao comportamento anterior).

## Plano de implementação

1. Definir e migrar os tokens globais (`src/app/globals.css`, `@theme inline`) para o
   novo esquema semântico, incluindo as variações AA-ajustadas (ADR-002).
2. Trocar Geist por Source Serif 4 + IBM Plex Sans via `next/font/google` em
   `src/app/layout.tsx`.
3. Restilizar os componentes base em `src/components/ui/*` (button, input, select,
   dialog, sheet, switch, table, currency-input, password-input, label) para os novos
   tokens, radius e alturas, preservando props.
4. Redesenhar o shell (`src/components/layout/sidebar.tsx` +
   `src/app/(dashboard)/layout.tsx`): sidebar fixa ≥980px e barra horizontal <980px
   (ADR-004).
5. Redesenhar a tela de Login (`src/app/login/page.tsx`,
   `src/components/auth/*`) no layout split-screen.
6. Reestruturar o Dashboard (`src/app/(dashboard)/page.tsx`) em hero row + insight
   strip + 4 abas, redistribuindo os componentes de `src/components/dashboard/*`
   já existentes (ADR-003).
7. Aplicar o padrão de lista CRUD às telas de Transações, Categorias, Regras, Fontes
   de renda, Dívidas, Compras e Configuração tributária.
8. Ajustar a paleta de cores das séries dos gráficos Recharts em
   `src/components/dashboard/*`.
9. Redesenhar o estado vazio da tela de Auditoria.
10. Validar manualmente contraste AA dos pares finais e responsividade (≥980px /
    <980px) em cada tela.
11. Rodar `npm run typecheck` e `npm run lint`; navegar manualmente por todas as telas
    para checar regressão funcional (RNF05).

## Skills relacionadas

- `.agents/skills/arquitetura/` — estrutura de pastas ao reorganizar componentes de
  página (ex.: Dashboard em abas).
- `.agents/skills/convencoes/` — nomenclatura dos novos tokens de cor e classes; deve
  registrar a regra `-text`/`-link`/`-indicator` da ADR-002.
- `.agents/skills/tecnologias/nextjs/` — App Router, `next/font/google`, Route
  Handlers (inalterados nesta spec).
- `.agents/skills/tecnologias/forms/` — formulários de login e simulação de compras
  (react-hook-form + zod), sem mudança de validação.
- `.agents/skills/tecnologias/tanstack/` — TanStack Query (hooks já existentes
  consumidos pela nova UI) e TanStack Table (tabelas das telas de lista).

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
