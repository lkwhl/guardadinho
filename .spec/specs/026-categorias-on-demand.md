# Spec 026 — Criação e edição de categoria on demand nos inputs de categoria

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia.

| Campo | Valor |
|-------|-------|
| ID | 026 |
| Slug | `categorias-on-demand` |
| Status | Concluída |
| Criada em | 2026-07-27 |
| Atualizada em | 2026-07-27 |
| Responsável | Usuário (dono do produto) |

## Objetivo

Permitir que o usuário crie e edite categorias diretamente de qualquer campo de
categoria do sistema (regra recorrente, dívida, fonte de renda e cenário de
projeção), sem interromper o formulário em andamento para navegar até a tela de
Categorias (spec 002). Reduz o atrito de "esqueci de cadastrar a categoria antes"
durante o uso normal do produto.

## Contexto

Categorias (`categories`) são pré-requisito de dado para praticamente todo o
modelo financeiro do Guardadinho (PRD → ADR-002: cada conta fixa/variável tem sua
própria categoria). Hoje o único jeito de criar ou editar uma categoria é a tela
dedicada `/categorias` (spec 002, `CategoriaFormDialog` + hooks
`useCriarCategoria`/`useAtualizarCategoria`/`useCategorias`). Quatro formulários
espalhados pelo produto selecionam `categoria_id` via um `<select>` HTML nativo
(`components/ui/select.tsx`) alimentado por `useCategorias()`, sem nenhum atalho
de criação/edição inline:

- `regra-form-dialog.tsx` (regra recorrente — spec 003)
- `divida-form-dialog.tsx` (dívida — spec 009)
- `fonte-renda-form-dialog.tsx` (fonte de renda — spec 003/012)
- `gerar-projecao-dialog.tsx`, campo do cenário (spec 005)

Levantamento do código mostra uma inconsistência hoje: `regra-form-dialog` e
`divida-form-dialog` listam categorias de **qualquer tipo** (sem filtrar por
receita/despesa); `fonte-renda-form-dialog` também lista qualquer tipo; só o
campo de cenário em `gerar-projecao-dialog` já filtra para `receita`
(`categorias.filter((c) => c.tipo === "receita")`). Um `<select>` HTML nativo não
suporta conteúdo interativo (um botão de editar) dentro de uma opção em nenhum
navegador — a lista abaixo (Design técnico) detalha a decisão de trocar o
componente por um dropdown customizado para viabilizar essa interação.

## Escopo

**Dentro do escopo**
- Um novo componente de seleção de categoria, usado nos 4 pontos listados acima,
  que substitui o `<select>` nativo atual.
- No topo da lista de opções, uma entrada fixa "Nova categoria".
- Ao lado do nome de cada categoria listada, um botão de editar.
- Cada um dos 4 pontos passa a filtrar as categorias exibidas pelo tipo esperado
  do seu contexto: `despesa` para regra recorrente e dívida; `receita` para fonte
  de renda e para o campo de cenário de `gerar-projecao-dialog`.
- Ao acionar "Nova categoria", abertura do formulário de criação já existente
  (`CategoriaFormDialog`, spec 002) com o campo Tipo pré-selecionado conforme o
  tipo esperado do contexto, mas editável.
- Após salvar a criação, atualização da lista de categorias do campo sem recarregar
  a página; se a categoria criada tiver o tipo esperado do contexto, ela é
  selecionada automaticamente no campo.
- Ao acionar o botão de editar de uma categoria, abertura do formulário de edição
  já existente (`CategoriaFormDialog`) para aquela categoria; após salvar, a lista
  do campo é atualizada sem recarregar a página.
- SE a categoria que estava selecionada no campo for editada (pelo próprio botão
  de editar do dropdown) para um tipo diferente do esperado pelo contexto, o
  campo tem sua seleção limpa.

**Fora do escopo**
- Exclusão de categoria a partir do dropdown embutido — permanece exclusiva da
  tela de Categorias (RF12/RF13 da spec 002); esta spec não adiciona nenhum botão
  de excluir aos 4 pontos.
- Busca/filtro textual dentro do dropdown.
- Qualquer alteração de contrato dos endpoints `GET/POST/PATCH /api/categorias`
  ou do schema `CategoriaInputSchema` (spec 002) — reaproveitados como estão.
- Novos campos em `categories` (cor, ícone, etc.).
- Migração de dados de categorias já cadastradas com tipo "incoerente" para o seu
  vínculo atual (ex.: uma dívida hoje referenciando uma categoria de tipo
  `receita`) — ver Riscos e trade-offs.
- Aplicar o padrão a qualquer campo fora dos 4 pontos mapeados (ex.: colunas de
  tabela que só exibem o nome da categoria como texto, sem seleção).

## Histórias de usuário

- **HU01** — Como usuário, quero criar uma categoria diretamente do campo de
  categoria de um formulário (regra recorrente, dívida, fonte de renda ou
  cenário de projeção), para não precisar interromper o cadastro e navegar até a
  tela de Categorias.
- **HU02** — Como usuário, quero editar uma categoria diretamente do campo de
  categoria de um formulário, para corrigir um nome errado sem sair do fluxo
  atual.
- **HU03** — Como usuário, quero que o campo de categoria mostre só as
  categorias do tipo relevante para aquele formulário, para não me confundir
  escolhendo uma categoria de receita num cadastro de despesa (ou vice-versa).

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário (dono do produto) | Único ator — já autenticado; usa os formulários de regra recorrente, dívida, fonte de renda e geração de projeção |

## Requisitos Funcionais (EARS)

- **RF01** (HU03) — O sistema DEVE exibir, no campo de categoria de regra
  recorrente e de dívida, somente categorias do tipo `despesa`. _(ubíquo)_
- **RF02** (HU03) — O sistema DEVE exibir, no campo de categoria de fonte de
  renda e no campo de categoria do cenário de projeção, somente categorias do
  tipo `receita`. _(ubíquo)_
- **RF03** (HU01) — QUANDO o usuário abrir o campo de categoria de qualquer um
  dos 4 formulários, o sistema DEVE exibir uma opção "Nova categoria" fixada no
  topo da lista, antes das categorias existentes. _(evento)_
- **RF04** (HU01) — QUANDO o usuário selecionar "Nova categoria", o sistema
  DEVE abrir o formulário de criação de categoria com o campo Tipo pré-preenchido
  com o tipo esperado do contexto (`despesa` ou `receita`), permanecendo
  editável. _(evento)_
- **RF05** (HU01) — QUANDO o usuário salvar a criação de uma categoria a partir
  do campo de categoria, o sistema DEVE atualizar a lista de categorias exibida
  nesse campo sem exigir recarregar a página. _(evento)_
- **RF06** (HU01) — QUANDO a categoria criada a partir do campo tiver o mesmo
  tipo esperado pelo contexto, o sistema DEVE selecioná-la automaticamente nesse
  campo. _(evento)_
- **RF07** (HU01) — SE a categoria criada a partir do campo tiver tipo diferente
  do esperado pelo contexto, ENTÃO o sistema DEVE manter o campo sem selecionar
  nenhuma categoria automaticamente, mesmo com a categoria já persistida e
  disponível em outros campos do seu tipo. _(indesejado)_
- **RF08** (HU02) — O sistema DEVE exibir um botão de editar ao lado do nome de
  cada categoria listada no campo. _(ubíquo)_
- **RF09** (HU02) — QUANDO o usuário acionar o botão de editar de uma categoria
  no campo, o sistema DEVE abrir o formulário de edição dessa categoria
  preenchido com seus dados atuais, sem alterar a categoria atualmente
  selecionada no campo. _(evento)_
- **RF10** (HU02) — QUANDO o usuário salvar a edição de uma categoria a partir
  do campo, o sistema DEVE atualizar o nome/tipo exibido na lista desse campo
  sem exigir recarregar a página. _(evento)_
- **RF11** (HU02, HU03) — SE a categoria selecionada no campo for editada para
  um tipo diferente do esperado pelo contexto, ENTÃO o sistema DEVE limpar a
  seleção desse campo. _(indesejado)_
- **RF12** (HU01, HU02) — SE a criação ou a edição de categoria a partir do
  campo falhar (ex.: nome duplicado para o mesmo tipo, RF10 da spec 002), ENTÃO
  o sistema DEVE exibir a mesma mensagem de erro já usada na tela de Categorias,
  mantendo o formulário de origem sem alterar a seleção do campo. _(indesejado)_

## Requisitos Não-Funcionais

- **RNF01** — O componente de seleção de categoria DEVE ser navegável
  inteiramente por teclado (abrir com Enter/Espaço, navegar itens com setas,
  ativar "Nova categoria"/editar com Enter, fechar com Esc), consistente com
  RNF02 da spec 002.
- **RNF02** — A dependência `@radix-ui/react-popover` instalada DEVE ser
  compatível com `react@19.2.4` sem a flag `--legacy-peer-deps` (verificado:
  `@radix-ui/react-popover@1.1.23` aceita `react: "^19.0"` em
  `peerDependencies`).
- **RNF03** — A interface do componente DEVE usar exclusivamente a paleta
  monocromática zinc em modo claro, sem suporte a modo escuro (herda ADR-007 do
  PRD), visualmente consistente com o `<select>` que substitui.
- **RNF04** — Toda validação de entrada do formulário de categoria aberto a
  partir do campo (criação ou edição) DEVE reaproveitar o `CategoriaInputSchema`
  já existente (RNF02 do PRD), sem schema duplicado.

## Design técnico

Novo componente `components/categorias/categoria-select.tsx` (Client Component),
que substitui o uso direto do `<Select>` nativo para `categoria_id` nos 4 pontos
listados no Escopo. Recebe como props o valor selecionado, um callback de
mudança e o `tipo` esperado do contexto (`"receita" | "despesa"`) — integrado ao
`react-hook-form` via `Controller` em vez de `register`, já que deixa de ser um
elemento HTML nativo.

Internamente, o componente usa `@radix-ui/react-popover` para abrir/fechar um
painel abaixo de um botão "trigger" com a mesma aparência visual do `<Select>`
atual (borda, altura, ícone de seta). Dentro do painel:
1. Uma linha fixa "Nova categoria" no topo.
2. A lista de categorias já filtradas por `tipo` a partir dos dados de
   `useCategorias()` (filtro em memória, sem endpoint novo — mesma linha de
   raciocínio do ADR-029 do PRD: volume baixo, dado já buscado).
3. Cada linha de categoria renderiza um botão principal (nome — seleciona e
   fecha o popover) e um botão secundário de editar (ícone, abre o formulário de
   edição sem fechar o popover nem alterar a seleção atual — RF09).

"Nova categoria" e o botão de editar abrem o `CategoriaFormDialog` já existente
(spec 002) por cima do popover. O `CategoriaFormDialog` ganha um novo prop
opcional de tipo inicial, usado apenas no modo de criação para pré-selecionar o
campo Tipo (RF04); seu modo de edição não muda. No `onSuccess` da mutation de
criação, o `CategoriaSelect` compara o `tipo` da categoria retornada com o
`tipo` esperado do contexto e, se coincidirem, chama o `onChange` do campo
(RF06/RF07). A invalidação de `categoriasKeys.all` já feita pelos hooks
`useCriarCategoria`/`useAtualizarCategoria` (spec 002) garante que a lista do
popover reflita a mudança sem lógica de refetch nova (RF05/RF10). Quando a
categoria editada é a que estava selecionada e seu novo `tipo` deixa de bater
com o esperado, o componente limpa o valor do campo (`onChange(undefined)`,
RF11).

Os 4 formulários trocam `<Select id="categoria_id" {...register("categoria_id")}>`
por `<Controller name="categoria_id" render={...} />` envolvendo o novo
`<CategoriaSelect tipo="despesa" .../>` (ou `tipo="receita"`, conforme o
formulário).

### Contratos (API / dados)

Nenhuma alteração em endpoints, payloads ou no schema `categories` — reaproveita
integralmente `GET/POST/PATCH /api/categorias` e `CategoriaInputSchema`
definidos na spec 002. A filtragem por tipo (RF01/RF02) acontece inteiramente no
client, sobre o array já retornado por `GET /api/categorias`.

### Integrações externas

Nenhuma.

## Dependências

- Spec 002 (`sidebar-categorias`) — `CategoriaFormDialog`, hooks de
  `use-categorias.ts`, endpoints `/api/categorias`, `CategoriaInputSchema`.
- Spec 003 (`regras-fontes-tributos`) — `regra-form-dialog.tsx`,
  `fonte-renda-form-dialog.tsx`.
- Spec 009 (`dividas-compras`) — `divida-form-dialog.tsx`.
- Spec 005 (`transacoes-projecao-dashboard`) — `gerar-projecao-dialog.tsx`.
- Nova dependência de pacote: `@radix-ui/react-popover@^1.1` (confirmada
  compatível com `react@19.2.4`).
- `.agents/skills/arquitetura/`, `.agents/skills/convencoes/`,
  `.agents/skills/tecnologias/forms/`, `.agents/skills/tecnologias/tanstack/`.

## Decisões técnicas (ADRs)

### ADR-001 — Filtro por tipo aplicado nos 4 pontos, fechando uma inconsistência existente (atende: RF01, RF02)
- **Contexto:** hoje `regra-form-dialog`, `divida-form-dialog` e
  `fonte-renda-form-dialog` listam categorias de qualquer tipo (sem filtro); só
  o campo de cenário em `gerar-projecao-dialog` já filtra para `receita`. Nenhuma
  spec anterior definiu esse comportamento como intencional.
- **Decisão:** ao introduzir o novo componente de seleção, os 4 pontos passam a
  filtrar por tipo (`despesa` para regra recorrente e dívida; `receita` para
  fonte de renda e cenário de projeção), unificando o comportamento.
- **Motivo:** decisão explícita do usuário durante a clarificação desta spec —
  sem o filtro, "Nova categoria" poderia deixar visível, ou o usuário poderia
  selecionar, uma categoria de tipo incompatível com aquele cadastro.
- **Consequências:** categorias já vinculadas hoje a um registro com tipo
  "incoerente" (ex.: uma dívida referenciando uma categoria de tipo `receita`)
  ficam ausentes da lista ao reabrir o formulário de edição — sem migração de
  dados nesta spec (ver Riscos e trade-offs).

### ADR-002 — Componente de seleção customizado com `@radix-ui/react-popover`, não `<select>` nativo (atende: RF03, RF08)
- **Contexto:** o `<select>` nativo usado hoje
  (`components/ui/select.tsx`) não suporta conteúdo interativo (um botão de
  editar) dentro de uma opção em nenhum navegador. Era preciso escolher entre
  construir um popover 100% próprio (padrão já usado no projeto para
  `CurrencyInput`, ADR-011 do PRD) ou adotar uma lib headless para
  posicionamento, foco e fechamento por clique fora/Esc.
- **Decisão:** adotar `@radix-ui/react-popover` (compatível com
  `react@19.2.4`) para o container do dropdown; a lista de categorias e os
  botões de ação (selecionar/editar) são markup próprio dentro do popover — não
  um componente de listbox/select da Radix.
- **Motivo:** decisão explícita do usuário — reimplementar foco/Esc/clique-fora/
  posicionamento de um popover à mão é mais risco de acessibilidade do que
  adotar uma lib madura e já validada como compatível com a stack; usar Popover
  (em vez de Select) evita quebrar a semântica ARIA de um listbox nativo, já
  que um botão de editar dentro do papel de "opção" não é um padrão válido de
  listbox.
- **Consequências:** primeira dependência de UI headless do projeto — abre
  precedente para reaproveitar `@radix-ui/react-popover` (ou outros primitivos
  Radix) em vez de sempre construir do zero; o `package.json`/lockfile ganham a
  dependência nova.

### ADR-003 — "Nova categoria" e edição reaproveitam o `CategoriaFormDialog` existente (atende: RF04, RF09)
- **Contexto:** era preciso decidir entre um formulário de categoria
  simplificado embutido no popover ou reabrir o `Dialog` já usado na tela de
  Categorias (spec 002).
- **Decisão:** reaproveitar o `CategoriaFormDialog` existente, aberto por cima
  do popover; em modo de criação, ele recebe o tipo esperado do contexto como
  valor inicial (editável) do campo Tipo.
- **Motivo:** evita duplicar validação (zod), mensagens de erro (nome
  duplicado, RF10 da spec 002) e estilo visual — o componente já existente cobre
  exatamente o caso de uso.
- **Consequências:** o `CategoriaFormDialog` ganha um prop opcional novo (tipo
  inicial), usado só no modo de criação; seu contrato de edição não muda.

## Riscos e trade-offs

- **Risco:** categorias já usadas por regras/dívidas/fontes de renda com tipo
  "incoerente" em relação ao seu vínculo (ex.: uma dívida referenciando uma
  categoria de tipo `receita`) ficam invisíveis no dropdown filtrado, mesmo
  continuando válidas no banco → **Mitigação:** o valor atual do campo continua
  funcionando normalmente na submissão do formulário (o filtro só afeta a lista
  de opções exibidas, não a validação); trocar essa categoria exige escolher uma
  do tipo correto. Nenhuma migração de dados prevista nesta spec.
- **Risco:** nova dependência externa (`@radix-ui/react-popover`) — primeira do
  tipo no projeto → **Mitigação:** pacote oficial do ecossistema Radix, amplamente
  usado, com compatibilidade com `react@19.2.4` confirmada antes da decisão.
- **Trade-off:** os 4 formulários precisam migrar de `register("categoria_id")`
  para `Controller` + `CategoriaSelect` — mudança mecânica, mas que toca 4
  arquivos existentes simultaneamente.

## Critérios de aceitação

- [ ] (RF01) O campo de categoria de regra recorrente e de dívida DEVE listar
  somente categorias do tipo `despesa`.
- [ ] (RF02) O campo de categoria de fonte de renda e do cenário de projeção
  DEVE listar somente categorias do tipo `receita`.
- [ ] (RF03) QUANDO o usuário abrir qualquer um dos 4 campos de categoria, o
  sistema DEVE exibir "Nova categoria" no topo da lista.
- [ ] (RF04) QUANDO o usuário selecionar "Nova categoria", o sistema DEVE abrir
  o formulário de criação com o Tipo pré-selecionado pelo contexto e editável.
- [ ] (RF05) QUANDO o usuário salvar uma categoria criada pelo campo, a lista
  desse campo DEVE refletir a nova categoria sem recarregar a página.
- [ ] (RF06) QUANDO a categoria criada tiver o tipo esperado do contexto, o
  sistema DEVE selecioná-la automaticamente no campo de origem.
- [ ] (RF07) SE a categoria criada tiver tipo diferente do esperado, ENTÃO o
  sistema DEVE manter o campo sem seleção automática.
- [ ] (RF08) Cada categoria listada no campo DEVE exibir um botão de editar ao
  lado do nome.
- [ ] (RF09) QUANDO o usuário acionar o botão de editar, o sistema DEVE abrir o
  formulário de edição da categoria correspondente, sem alterar a seleção atual
  do campo.
- [ ] (RF10) QUANDO o usuário salvar uma edição de categoria pelo campo, a
  lista desse campo DEVE refletir nome/tipo atualizados sem recarregar a
  página.
- [ ] (RF11) SE a categoria selecionada for editada para um tipo diferente do
  esperado pelo contexto, ENTÃO o sistema DEVE limpar a seleção do campo.
- [ ] (RF12) SE a criação/edição pelo campo falhar, ENTÃO o sistema DEVE exibir
  a mensagem de erro correspondente sem alterar a seleção do campo de origem.

## Plano de implementação

1. Instalar `@radix-ui/react-popover@^1.1` e validar que o build/typecheck
   passam sem `--legacy-peer-deps`.
2. Adicionar ao `CategoriaFormDialog` (spec 002) um prop opcional de tipo
   inicial, usado só no modo de criação para pré-selecionar o campo Tipo.
3. Criar `components/categorias/categoria-select.tsx`: popover com trigger no
   estilo do `<Select>` atual, item fixo "Nova categoria", lista filtrada por
   `tipo` a partir de `useCategorias()`, botão de editar por item, e a lógica
   de seleção automática/limpeza descrita no Design técnico.
4. Substituir o `<Select>` nativo de `categoria_id` por `<Controller>` +
   `<CategoriaSelect tipo="despesa" .../>` em `regra-form-dialog.tsx` e
   `divida-form-dialog.tsx`.
5. Substituir o `<Select>` nativo de `categoria_id` por `<Controller>` +
   `<CategoriaSelect tipo="receita" .../>` em `fonte-renda-form-dialog.tsx` e
   no campo de cenário de `gerar-projecao-dialog.tsx`.
6. Validar manualmente cada critério de aceitação listado acima.

## Skills relacionadas

- `.agents/skills/arquitetura/` — local do novo componente
  (`components/categorias/`), reaproveitamento de hooks/queries/actions já
  existentes, sem Route Handler novo.
- `.agents/skills/convencoes/` — nomenclatura do componente/props em português,
  reaproveitamento das mensagens de erro já padronizadas.
- `.agents/skills/tecnologias/forms/` — integração `react-hook-form` + zod via
  `Controller` para um campo que deixa de ser um elemento HTML nativo.
- `.agents/skills/tecnologias/tanstack/` — reaproveitamento da `queryKey` e da
  invalidação já existentes em `use-categorias.ts`, sem query nova.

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
