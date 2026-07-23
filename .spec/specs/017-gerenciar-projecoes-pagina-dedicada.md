# Spec 017 — Gerenciar projeções como página dedicada, com ordenação

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia.

| Campo | Valor |
|-------|-------|
| ID | 017 |
| Slug | `gerenciar-projecoes-pagina-dedicada` |
| Status | Concluída |
| Criada em | 2026-07-23 |
| Atualizada em | 2026-07-23 |
| Responsável | Lucas Kuhl |

## Objetivo

A spec 016 implementou "Gerenciar projeções" como um modal — funcional, mas
apertado para revisar uma lista potencialmente longa antes de excluir. Esta spec
transforma essa mesma funcionalidade numa página própria, com mais espaço e
ordenação por coluna, mantendo o mesmo fluxo de entrada (só pelo botão na tela de
Transações, sem virar um destino de navegação principal).

## Contexto

`GerenciarProjecoesDialog` ([gerenciar-projecoes-dialog.tsx](src/components/transacoes/gerenciar-projecoes-dialog.tsx),
spec 016) já implementa toda a lógica de negócio: listar projeções elegíveis via
`GET /api/transacoes/projecoes`, selecionar (individual ou "todas"), confirmar
com contagem, e excluir em massa via `DELETE /api/transacoes/projecoes` — nada
disso muda aqui, só a casca de UI. A tabela do modal já usa TanStack Table
(`useReactTable`), mas sem ordenação por coluna, diferente do padrão do restante
do produto (`TransacoesTable`, `HistoricoTributarioTable`: `SortingState` + ícone
`ArrowUpDown`). O `Sidebar` ([sidebar.tsx:22-32](src/components/layout/sidebar.tsx#L22-L32))
tem uma lista fixa de itens de navegação principal — a rota nova não entra nessa
lista, mantendo a mesma discrição de acesso que o modal já tinha (só alcançável a
partir da tela de Transações).

## Escopo

**Dentro do escopo**
- Nova rota `/transacoes/projecoes`, substituindo o modal `GerenciarProjecoesDialog`
  pela mesma funcionalidade em uma página própria.
- O botão "Gerenciar projeções" na tela de Transações passa a navegar para essa
  rota, em vez de abrir um dialog.
- A rota nova não aparece no menu lateral (`Sidebar`/`NAV_ITEMS`) — só alcançável
  clicando no botão da tela de Transações.
- Um link/botão para voltar à tela de Transações a partir da página nova.
- Ordenação por coluna (data, categoria, tipo, origem, valor) na tabela de
  projeções, mesmo padrão (`SortingState` + ícone) das demais tabelas do sistema.
- Reaproveitamento integral do comportamento de dados já validado na spec 016:
  listagem filtrada (RF01), exibição de colunas (RF02), selecionar todas (RF03),
  confirmação com contagem (RF04), exclusão em lote (RF05), proteção server-side
  (RF06), nunca excluir mês passado (RF07), atualização automática (RF08) — todos
  da spec 016, sem alteração de comportamento.

**Fora do escopo**
- Qualquer mudança de contrato de API (`GET`/`DELETE /api/transacoes/projecoes`
  continuam exatamente como estão).
- Qualquer mudança de regra de negócio da exclusão em massa (já coberta e
  congelada pela spec 016).
- Bloqueio técnico contra acesso direto pela URL (ex.: exigir um parâmetro de
  origem) — a rota é discreta (fora do Sidebar), mas navegável diretamente por
  quem souber o link, mesmo padrão de outras páginas de detalhe do produto.

## Histórias de usuário

- **HU01** — Como usuário, quero acessar "Gerenciar projeções" como uma tela
  própria em vez de um popup, para ter mais espaço para revisar a lista antes de
  excluir.
- **HU02** — Como usuário, quero chegar nessa tela sempre pelo fluxo natural
  (Transações → botão "Gerenciar projeções"), sem ela aparecer como um destino
  de navegação separado, para manter o menu principal enxuto.
- **HU03** — Como usuário, quero poder ordenar a lista de projeções por qualquer
  coluna, igual às outras tabelas do sistema, para organizar a visualização antes
  de selecionar o que excluir.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário autenticado (único usuário da V1) | Navega até a página, ordena, seleciona e exclui projeções |

## Requisitos Funcionais (EARS)

- **RF01** (HU01) — O sistema DEVE oferecer "Gerenciar projeções" como uma página
  própria, na rota `/transacoes/projecoes`, substituindo o modal usado
  anteriormente (spec 016). _(ubíquo)_
- **RF02** (HU02) — QUANDO o usuário clicar em "Gerenciar projeções" na tela de
  Transações, o sistema DEVE navegar para `/transacoes/projecoes` em vez de abrir
  um dialog. _(evento)_
- **RF03** (HU02) — A rota `/transacoes/projecoes` NÃO DEVE aparecer como item no
  menu lateral (`Sidebar`). _(ubíquo)_
- **RF04** (HU01) — A página `/transacoes/projecoes` DEVE oferecer um link ou
  botão que retorna à tela de Transações. _(ubíquo)_
- **RF05** (HU03) — A tabela de projeções DEVE permitir ordenação por qualquer
  coluna (data, categoria, tipo, origem, valor), mesmo padrão de `SortingState` e
  ícone já usado em `TransacoesTable`/`HistoricoTributarioTable`. _(ubíquo)_
- **RF06** (HU01) — A página `/transacoes/projecoes` DEVE reaproveitar
  integralmente o comportamento de dados da spec 016 (RF01-RF08 daquela spec:
  filtro de elegibilidade, colunas exibidas, seleção múltipla, "selecionar
  todas", confirmação com contagem, exclusão em lote, proteção server-side,
  nunca excluir mês passado, atualização automática de `transacoes`/`projecao`),
  sem nenhuma alteração de comportamento. _(ubíquo)_

## Requisitos Não-Funcionais

- Herda RNF01-05 do PRD e RNF-A da spec 016 (exclusão via `DELETE` único, sem
  RPC) — nenhuma mudança de backend nesta spec.

## Design técnico

A lógica hoje concentrada em `GerenciarProjecoesDialog` é dividida em duas
camadas, seguindo o padrão já usado por `TransacoesTable`/`transacoes/page.tsx`:

- `app/(dashboard)/transacoes/projecoes/page.tsx` — página que busca os dados
  (`useProjecoesElegiveis`, sempre habilitado, sem depender de estado de
  abertura de modal), mantém o estado de seleção, exibe a confirmação de
  exclusão (RF04 da spec 016) e o link de volta (RF04 desta spec).
- `components/transacoes/projecoes-table.tsx` — componente de tabela puro
  (TanStack Table com `SortingState`, coluna de seleção e coluna "selecionar
  todas" no cabeçalho), recebendo os dados e callbacks de seleção via props —
  mesma separação leitura/apresentação já usada no projeto.

O botão "Gerenciar projeções" em `transacoes/page.tsx` troca `onClick` (abrir
dialog) por um `Link`/`router.push` para `/transacoes/projecoes` (RF02).
`NAV_ITEMS` em `sidebar.tsx` não recebe entrada para essa rota (RF03) — o Next.js
App Router já serve a rota normalmente sem precisar de nenhuma configuração
adicional para "escondê-la" da navegação.

### Contratos (API / dados)

Nenhuma mudança — reaproveita `GET`/`DELETE /api/transacoes/projecoes` exatamente
como definidos na spec 016.

### Integrações externas

Nenhuma.

## Dependências

- Spec 016 (`gerenciar-exclusao-projecoes`) — toda a lógica de dados, endpoints e
  regras de exclusão; esta spec só muda a casca de UI/rota, sem tocar no
  comportamento already congelado por ela.

## Decisões técnicas (ADRs)

### ADR-A — Página dedicada em vez de modal (atende: RF01)
- **Contexto:** o modal da spec 016 funciona, mas fica apertado para revisar uma
  lista potencialmente longa de projeções antes de excluir, especialmente com
  ordenação por coluna adicionada.
- **Decisão:** mover "Gerenciar projeções" para uma página própria
  (`/transacoes/projecoes`), removendo o modal.
- **Motivo:** decisão explícita do usuário — mais espaço de tela para uma tabela
  que pode crescer (todas as projeções futuras de todos os meses).
- **Consequências:** o componente `GerenciarProjecoesDialog` é removido; a
  lógica é redistribuída entre a página nova e um componente de tabela.

### ADR-B — Rota fora do menu lateral, sem bloqueio técnico de acesso direto (atende: RF03)
- **Contexto:** era preciso decidir se a rota nova vira um item de navegação
  principal (Sidebar) ou permanece uma ação acessível só a partir de outra tela.
- **Decisão:** `/transacoes/projecoes` não entra em `NAV_ITEMS`; o único caminho
  "oficial" é o botão em Transações, mas a rota continua tecnicamente acessível
  por URL direta, sem guard adicional.
- **Motivo:** decisão explícita do usuário — mantém o menu principal enxuto
  (ação de manutenção pontual, não uma seção do dia a dia do produto) sem
  introduzir um mecanismo de bloqueio de rota inédito no projeto.
- **Consequências:** quem souber a URL acessa direto — aceitável, já que não há
  dado sensível adicional exposto além do que a própria tela de Transações já
  mostra.

### ADR-C — Ordenação por coluna seguindo o padrão já estabelecido (atende: RF05)
- **Contexto:** o modal original não tinha ordenação; as demais tabelas do
  sistema (`TransacoesTable`, `HistoricoTributarioTable`) sempre têm.
- **Decisão:** `projecoes-table.tsx` adota o mesmo padrão de `SortingState` +
  ícone `ArrowUpDown` por coluna.
- **Motivo:** decisão explícita do usuário — consistência com o restante do
  produto.
- **Consequências:** nenhuma — é a adoção de um padrão já validado, sem
  variação nova.

## Riscos e trade-offs

- Rota acessível por URL direta sem guard (ADR-B) → mitigação: não expõe nada
  que a tela de Transações já não exponha; usuário único do produto (RNF01 do
  PRD).

## Critérios de aceitação

- [ ] (RF01) "Gerenciar projeções" DEVE existir como página própria em
      `/transacoes/projecoes`, sem o modal anterior.
- [ ] (RF02) Clicar em "Gerenciar projeções" em Transações DEVE navegar para
      `/transacoes/projecoes`.
- [ ] (RF03) `/transacoes/projecoes` NÃO DEVE aparecer no menu lateral.
- [ ] (RF04) A página DEVE ter um link/botão de volta para Transações.
- [ ] (RF05) A tabela DEVE permitir ordenar por qualquer coluna exibida.
- [ ] (RF06) Todo o comportamento de dados (RF01-RF08 da spec 016) DEVE
      continuar funcionando sem alteração, na nova página.

## Plano de implementação

1. Criar `components/transacoes/projecoes-table.tsx` (tabela pura, com
   `SortingState`, coluna de seleção e "selecionar todas" no cabeçalho),
   extraindo a lógica de apresentação de `GerenciarProjecoesDialog`.
2. Criar `app/(dashboard)/transacoes/projecoes/page.tsx` (busca de dados, estado
   de seleção, confirmação de exclusão, link de volta), reaproveitando os hooks
   já existentes (`useProjecoesElegiveis`, `useExcluirProjecoesEmMassa`,
   `useCategorias`, `useRegras`, `useDividas`, `useFontesRenda`).
3. Atualizar o botão "Gerenciar projeções" em `transacoes/page.tsx` para navegar
   via `Link`/`router.push` em vez de abrir o dialog; remover o estado
   `dialogGerenciarAberto` e a renderização do dialog antigo.
4. Remover `components/transacoes/gerenciar-projecoes-dialog.tsx`.
5. Validação manual (lint + typecheck, sem testes automatizados nesta fase):
   navegar Transações → Gerenciar projeções, ordenar por cada coluna, selecionar
   algumas/todas, excluir e confirmar atualização; conferir que a rota não
   aparece no Sidebar e que "voltar" funciona.

## Skills relacionadas

- `.agents/skills/arquitetura/` — estrutura de página nova em
  `app/(dashboard)/transacoes/projecoes/`, separação leitura (página) vs.
  apresentação (componente de tabela).
- `.agents/skills/tecnologias/tanstack/` — `SortingState` e `useReactTable` no
  novo componente de tabela, mesmo padrão das demais listagens do produto.
- `.agents/skills/convencoes/` — nomenclatura do novo arquivo/rota
  (`projecoes-table.tsx`, `/transacoes/projecoes`).

## Checklist de autorrevisão da spec

- [x] Nenhum marcador `[NECESSITA CLARIFICAÇÃO]` pendente.
- [x] Todo RF é observável, testável e usa um padrão EARS.
- [x] Todo RF rastreia a uma história de usuário; todo critério rastreia a um RF.
- [x] "Fora do escopo" está preenchido.
- [x] RNF são mensuráveis (sem termos vagos) — herdados do PRD e da spec 016.
- [x] Critérios de aceitação são verificáveis.
- [x] Toda ADR tem motivo e alternativas descartadas.
- [x] A spec não contém código de produção (descreve o quê/porquê, não o como).
- [x] Sem complexidade não justificada (sem bloqueio de rota inédito, por
      decisão explícita do usuário).
