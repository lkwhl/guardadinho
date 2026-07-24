# Spec 019 — Remoção da análise por IA e fixação do horizonte do Dashboard em 12 meses

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia.

| Campo | Valor |
|-------|-------|
| ID | 019 |
| Slug | `remover-ia-fixar-horizonte-dashboard` |
| Status | Concluída |
| Criada em | 2026-07-23 |
| Atualizada em | 2026-07-24 |
| Responsável | Usuário (dono do produto) |

## Objetivo

Simplificar o Dashboard removendo duas superfícies que o usuário decidiu não usar por
enquanto: a análise de gastos gerada por IA (spec 006/ADR-023 a ADR-026 do PRD) e o
seletor de "Horizonte" de visualização (1–12 meses). O Dashboard passa a exibir sempre
uma janela fixa de 12 meses, sem custo de IA por clique e sem um controle a mais para o
usuário operar.

## Contexto

A spec 006 introduziu a primeira (e até aqui única) integração paga do projeto — uma
chamada ao Claude por clique (`claude-opus-4-8`, ADR-023/ADR-024 do PRD) para gerar um
texto de análise a partir do resumo mensal já calculado. A análise é efêmera, sem
persistência (ADR-025). O usuário decidiu que essa análise não é necessária por
enquanto — sem reavaliação de custo/uso definida, é uma remoção completa, não uma
feature flag ou "esconder atrás de uma condição" (convenção do projeto: sem
feature flags/shims de compatibilidade).

Em paralelo, o Dashboard ([page.tsx](src/app/(dashboard)/page.tsx)) mantém um estado
local `meses` (padrão 6, ajustável de 1 a 12 via botões +/-) que controla quantos meses
`useResumoMensal` busca e exibe. O usuário quer eliminar essa decisão do dia a dia e
fixar sempre em 12 meses — o valor máximo já suportado hoje pelo controle, então não
introduz um horizonte novo, só remove a variabilidade.

Esta spec **não** afeta o campo "Quantos meses (1–12)" do diálogo "Gerar projeção" em
Transações ([gerar-projecao-dialog.tsx](src/components/transacoes/gerar-projecao-dialog.tsx)) —
é uma feature distinta (quantos meses **materializar** em `transactions`, RF02 do PRD),
não quantos meses **visualizar** no Dashboard. Confirmado explicitamente com o usuário.

## Escopo

**Dentro do escopo**
- Remover o botão "Analisar com IA" / card de análise do Dashboard, o endpoint que o
  atende, e toda a lógica de chamada à Anthropic API associada.
- Remover a dependência do SDK da Anthropic e a variável de ambiente associada, já que
  nenhuma outra feature do projeto as utiliza.
- Remover o seletor "Horizonte" (controle +/- e o texto "N meses") do topo do
  Dashboard.
- Fixar a busca de dados do Dashboard (`useResumoMensal`) em 12 meses, sempre a partir
  do mês atual, sem estado configurável pelo usuário.
- Registrar nesta spec a reversão do ADR-023 a ADR-026 do PRD (a propagação para o
  `prd.md` em si é feita pela skill `sdd-exec` ao concluir a implementação).

**Fora do escopo**
- O campo "Quantos meses (1–12)" do diálogo "Gerar projeção" (materialização) — não é
  tocado.
- Qualquer análise/insight assistido por IA em roadmap futuro — já listado no PRD como
  questão em aberto de roadmap distante, sem relação com esta remoção.
- Revogar/desativar a chave `ANTHROPIC_API_KEY` na console da Anthropic — ação
  operacional fora do repositório, não coberta por código.
- Qualquer mudança na lógica de cálculo de `buscarResumoMensal`, `SaldoMensal` ou nos
  demais gráficos/cards do Dashboard além da janela fixa de 12 meses.
- Migração de dados — a análise de IA nunca foi persistida (ADR-025 do PRD), então não
  há registro a limpar.

## Histórias de usuário

- **HU01** — Como usuário, quero que o Dashboard não ofereça mais análise gerada por
  IA, para não ter uma superfície de custo por clique que não pretendo usar por
  enquanto.
- **HU02** — Como usuário, quero que o Dashboard sempre mostre 12 meses de projeção
  sem eu precisar ajustar nada, para ter uma visão consistente sem uma decisão extra a
  cada visita.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário autenticado (único usuário da V1) | Acessa o Dashboard e passa a ver sempre 12 meses, sem opção de análise por IA nem de ajustar o horizonte |

## Requisitos Funcionais (EARS)

- **RF01** (HU01) — O sistema NÃO DEVE exibir nenhum controle, texto ou ação
  relacionados a análise por IA no Dashboard. _(ubíquo)_
- **RF02** (HU01) — O sistema NÃO DEVE expor nenhum endpoint, rota ou lógica de
  servidor que chame a Anthropic API. _(ubíquo)_
- **RF03** (HU02) — QUANDO o usuário abrir o Dashboard, o sistema DEVE carregar e
  exibir a projeção dos 12 meses a partir do mês atual, sem exigir nenhuma seleção
  prévia do usuário. _(evento)_
- **RF04** (HU02) — O sistema NÃO DEVE exibir nenhum controle para o usuário alterar a
  quantidade de meses exibidos no Dashboard. _(ubíquo)_
- **RF05** (HU02) — O sistema DEVE manter o card "Saldo do próximo mês" e o card
  "Receita/despesa do próximo mês" buscando sua própria janela de 2 meses (atual +
  seguinte), independente da janela fixa de 12 meses do restante do Dashboard —
  comportamento herdado do ADR-064 do PRD, não alterado por esta spec. _(ubíquo)_

## Requisitos Não-Funcionais

- **RNF01** — A remoção DEVE eliminar 100% das referências a `@anthropic-ai/sdk`,
  `ANTHROPIC_API_KEY` e ao endpoint de análise no código-fonte (`src/`), verificável
  por busca textual sem resultados.
- **RNF02** — `npm run typecheck` e `npm run lint` DEVEM passar sem erros após a
  remoção, sem import órfão ou tipo não utilizado relacionado à IA ou ao seletor de
  Horizonte.
- **RNF03** — A remoção NÃO DEVE alterar o comportamento de nenhum outro card, gráfico
  ou aba do Dashboard além do card/seletor removidos e da janela fixa de 12 meses.

## Design técnico

Remoção de código, sem introdução de abstração nova. No Dashboard
([page.tsx](src/app/(dashboard)/page.tsx)), o estado local `meses` (hoje
`useState(6)`) e o bloco de UI do seletor "Horizonte" são removidos; a chamada a
`useResumoMensal` passa a usar a constante `12` diretamente, sem estado associado. O
componente `AnaliseIACard` deixa de ser renderizado e é excluído junto com seu hook e
schema de input.

Trata-se de exclusão de arquivos/trechos existentes — sem novos componentes, camadas ou
dependências. O código de materialização, cálculo de saldo, gráficos e demais abas do
Dashboard não muda.

### Contratos (API / dados)

- **Removido:** `POST /api/dashboard/analise` (rota inteira,
  [route.ts](src/app/api/dashboard/analise/route.ts)).
- **Removido:** `AnaliseIAInputSchema` e o tipo `AnaliseIAInput`
  ([projecao.schema.ts](src/lib/schemas/projecao.schema.ts)) — os demais schemas do
  arquivo (`MaterializarProjecaoInputSchema`, `CenarioSchema`) não são tocados.
- **Sem mudança de contrato** em `GET /api/projecao` nem em `useResumoMensal` — o hook
  já aceita `meses` como parâmetro; o Dashboard passa a sempre chamá-lo com `12` em vez
  de um valor de estado. Outros consumidores (ex.: janela de 2 meses do "próximo mês")
  continuam inalterados.
- **Sem mudança de schema de banco** — nenhuma tabela armazenava dado de IA (ADR-025 do
  PRD).

### Integrações externas

- **Removida:** integração com a Anthropic API (`@anthropic-ai/sdk`,
  `client.messages.create`, modelo `claude-opus-4-8`). Nenhuma outra parte do projeto
  depende dela.

## Dependências

- Depende do estado atual da spec 005 (`buscarResumoMensal`/`useResumoMensal`) e da
  spec 015 (card "próximo mês" com busca independente do Horizonte, ADR-064) — ambos
  permanecem como estão, apenas deixam de receber um `meses` variável vindo de um
  seletor.
- Não depende de nenhuma spec ainda não implementada.

## Decisões técnicas (ADRs)

### ADR-001 — Remoção completa da análise por IA, sem feature flag (atende: RF01, RF02)
- **Contexto:** a spec 006 introduziu análise por IA como a primeira integração paga
  do projeto (ADR-026 do PRD), sem limite de uso definido. O usuário decidiu não usar
  essa capacidade por enquanto, sem previsão de retomada.
- **Decisão:** remover código, dependência e variável de ambiente por completo — não
  esconder atrás de uma flag nem manter a rota respondendo erro fixo.
- **Motivo:** convenção do projeto (CLAUDE.md) é não usar feature flags nem shims de
  compatibilidade para código não utilizado; reintroduzir a feature no futuro, se
  necessário, é uma nova spec com o contexto de então (modelo, custo, UX), não uma
  reativação de flag.
- **Consequências:** os ADR-023 a ADR-026 do PRD (decisões da spec 006 sobre chamada
  única, modelo, e ausência de persistência) passam a ser lidos como decisões
  históricas/revertidas por esta spec — propagação ao `prd.md` feita pela skill
  `sdd-exec`.

### ADR-002 — Horizonte do Dashboard fixado em 12 meses, sem estado configurável (atende: RF03, RF04)
- **Contexto:** o seletor "Horizonte" permitia 1–12 meses (padrão 6); o usuário quer
  eliminar essa decisão e sempre ver a janela máxima já suportada.
- **Decisão:** fixar em 12 (o teto que o próprio seletor já impunha), como constante
  no componente do Dashboard, sem UI de ajuste.
- **Motivo:** decisão explícita do usuário — reduz uma decisão do dia a dia sem
  reduzir a informação disponível (12 já era o máximo permitido).
- **Consequências:** se o usuário quiser ajustar o horizonte de visualização no
  futuro, isso exige uma nova spec revisitando esta decisão; o card "próximo mês"
  continua com busca independente (ADR-064 do PRD, não afetado).

## Riscos e trade-offs

- **Risco:** algum outro componente do Dashboard passar a assumir implicitamente que
  `meses` é sempre 12 (ex.: cálculo de média móvel ou de reserva projetada) e um ajuste
  futuro de horizonte precisar revisitar mais pontos do que só o seletor removido →
  mitigação: nenhuma lógica de cálculo é alterada por esta spec; qualquer acoplamento
  implícito já existiria hoje independente do valor de `meses` escolhido pelo usuário.
- **Trade-off:** perde-se a capacidade de visualizar um período mais curto (ex.: só o
  mês atual) sem editar código → aceito pelo usuário, coerente com o pedido de reduzir
  a superfície de configuração.

## Critérios de aceitação

- [x] (RF01) O Dashboard DEVE carregar sem nenhum card, botão ou texto relacionados a
  "Analisar com IA" ou análise gerada por IA.
- [x] (RF02) Uma busca por `anthropic`/`Anthropic`/`ANTHROPIC_API_KEY` em `src/`,
  `package.json` e `.env.example` DEVE retornar zero ocorrências.
- [x] (RF03) QUANDO o usuário abrir o Dashboard, o sistema DEVE exibir dados de 12
  meses de projeção sem nenhuma ação adicional do usuário.
- [x] (RF04) O Dashboard DEVE carregar sem nenhum controle "Horizonte" (botões +/- ou
  contador de meses) visível na tela.
- [x] (RF05) Os cards "Saldo do próximo mês" e "Receita/despesa do próximo mês" DEVEM
  continuar exibindo dados corretos do mês atual e do seguinte após a remoção.
- [x] (RNF02) `npm run typecheck` e `npm run lint` DEVEM concluir sem erros após a
  remoção.

## Plano de implementação

1. Remover `src/app/api/dashboard/analise/route.ts`,
   `src/lib/actions/gerar-analise-ia.ts`, `src/components/dashboard/analise-ia-card.tsx`
   e `src/hooks/use-analise-ia.ts`.
2. Remover `AnaliseIAInputSchema`/`AnaliseIAInput` de
   `src/lib/schemas/projecao.schema.ts`, sem tocar os demais schemas do arquivo.
3. Remover a dependência `@anthropic-ai/sdk` de `package.json` (e do lockfile) e a
   variável `ANTHROPIC_API_KEY` de `.env.example`.
4. Em `src/app/(dashboard)/page.tsx`: remover o estado `meses`/`setMeses`, o bloco de
   UI do seletor "Horizonte", a renderização de `AnaliseIACard`, e o import
   correspondente; substituir os usos de `meses` por uma constante `12`.
5. Rodar `npm run typecheck` e `npm run lint` para confirmar ausência de imports
   órfãos ou tipos não utilizados.
6. Verificação manual: abrir o Dashboard e confirmar visualmente que não há seletor de
   Horizonte nem card de IA, e que os dados exibidos cobrem 12 meses.

## Skills relacionadas

- `.agents/skills/arquitetura/` — remoção de Route Handler e reorganização de
  componente de página seguem o mesmo padrão de camadas já em uso.
- `.agents/skills/convencoes/` — nomenclatura dos arquivos removidos/ajustados segue o
  padrão já estabelecido no projeto.
- `.agents/skills/tecnologias/nextjs/` — remoção de rota em `app/api/`.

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
