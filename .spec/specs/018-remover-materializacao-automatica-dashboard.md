# Spec 018 — Remover materialização automática do dashboard

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia.

| Campo | Valor |
|-------|-------|
| ID | 018 |
| Slug | `remover-materializacao-automatica-dashboard` |
| Status | Concluída |
| Criada em | 2026-07-23 |
| Atualizada em | 2026-07-23 |
| Responsável | Lucas Kuhl |

## Objetivo

Hoje, abrir o dashboard materializa projeção automaticamente sempre que faltar
cobertura até um horizonte mínimo (ADR-045 do PRD). Esse mecanismo não distingue
"nunca materializado" de "materializado e apagado de propósito" — qualquer
limpeza manual de `transactions` (via SQL direto ou via "Gerenciar projeções",
specs 016/017) é desfeita automaticamente na próxima vez que o dashboard é
aberto. Esta spec remove essa automação: a materialização passa a acontecer
**só** quando o usuário clica em "Gerar projeção" (ou via os gatilhos já
existentes de criação/edição de regra/dívida, spec 013, que não mudam aqui).

## Contexto

`garantirHorizonteMinimo` ([materializar-projecao.ts:361-380](src/lib/actions/materializar-projecao.ts#L361-L380))
é chamada em `GET /api/dashboard/fluxo-caixa`
([route.ts](src/app/api/dashboard/fluxo-caixa/route.ts)) e verifica se existe
alguma `transaction` no mês a 62 dias à frente; se não existir, materializa de
novo, do mês atual até lá, para toda regra/dívida/fonte de renda ativa —
confirmado por busca no código, sem nenhum outro lugar chamando essa função,
`contarMesesEntre` ou `MAX_MESES_PROJECAO` (helpers exclusivos dela). O efeito
colateral de escrita numa rota `GET` também é uma inconsistência REST que esta
remoção resolve de quebra. A materialização automática ao criar/reativar/editar
o valor de uma regra recorrente ou dívida (spec 013, via função RPC) é um
gatilho **diferente**, não afetado por esta spec.

## Escopo

**Dentro do escopo**
- Remover a chamada a `garantirHorizonteMinimo` em
  `GET /api/dashboard/fluxo-caixa`.
- Remover `garantirHorizonteMinimo`, `contarMesesEntre` e `MAX_MESES_PROJECAO`
  de `materializar-projecao.ts` (sem nenhum outro lugar os utilizando).
- Atualizar a mensagem de estado vazio de `SaldoDestaqueCard` (mensagem padrão,
  usada para o saldo do mês atual), `ComprometidoLivreCard` e
  `ReservaDestaqueCard`, para convidar explicitamente o usuário a clicar em
  "Gerar projeção".

**Fora do escopo**
- Qualquer mudança na materialização automática disparada por criar, reativar
  ou editar o valor de uma regra recorrente ou dívida (spec 013) — gatilho
  diferente, continua exatamente como está.
- Qualquer mudança em `POST /api/projecao` ou no botão "Gerar projeção" —
  continuam funcionando exatamente como hoje.
- Mudança na mensagem de `ReceitaDespesaProximoMesCard` (spec 015) — já convida
  explicitamente a gerar a projeção, sem necessidade de ajuste.
- Qualquer novo lembrete automático (notificação, e-mail) para o usuário gerar
  a projeção periodicamente — fora de escopo do produto (PRD: sem notificações
  push).

## Histórias de usuário

- **HU01** — Como usuário, quero que a projeção só seja materializada quando
  eu clicar em "Gerar projeção", para ter controle total sobre quando os dados
  são gerados — inclusive depois de uma limpeza manual de transações.
- **HU02** — Como usuário, quero que os cards do dashboard me avisem
  claramente para gerar a projeção quando não houver dado, para saber o que
  fazer quando eles aparecerem vazios.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário autenticado (único usuário da V1) | Abre o dashboard e clica em "Gerar projeção" quando necessário |

## Requisitos Funcionais (EARS)

- **RF01** (HU01) — O sistema NÃO DEVE materializar nenhuma `transaction`
  automaticamente ao carregar o dashboard (`GET /api/dashboard/fluxo-caixa`).
  _(ubíquo)_
- **RF02** (HU01) — A materialização de projeção DEVE continuar ocorrendo
  apenas via ação explícita do usuário (clique em "Gerar projeção",
  `POST /api/projecao`) ou via os gatilhos de criação/reativação/edição de
  valor de regra recorrente ou dívida já existentes (spec 013), sem nenhum
  outro gatilho automático. _(ubíquo)_
- **RF03** (HU02) — SE não houver `transaction` materializada para o saldo do
  mês exibido, ENTÃO `SaldoDestaqueCard` DEVE exibir uma mensagem convidando o
  usuário a clicar em "Gerar projeção". _(indesejado)_
- **RF04** (HU02) — SE não houver `transaction` materializada no horizonte do
  card "Comprometido vs. livre", ENTÃO o sistema DEVE exibir uma mensagem
  convidando o usuário a clicar em "Gerar projeção". _(indesejado)_
- **RF05** (HU02) — SE não houver dado suficiente para calcular a "Reserva em
  12 meses", ENTÃO o card DEVE exibir uma mensagem convidando o usuário a
  clicar em "Gerar projeção". _(indesejado)_

## Requisitos Não-Funcionais

- Herda RNF01-05 do PRD — sem alvo novo; esta spec remove código e efeito
  colateral, não adiciona processamento.

## Design técnico

`GET /api/dashboard/fluxo-caixa` deixa de chamar `garantirHorizonteMinimo` e
passa a ser uma rota de leitura pura (`buscarConfiguracaoReserva`,
`calcularComprometidoLivre`, `calcularReservaProjetada`, sem nenhuma escrita).
`garantirHorizonteMinimo`, `contarMesesEntre` e `MAX_MESES_PROJECAO` são
removidas de `materializar-projecao.ts` (RF01) — `materializarProjecao` em si
não muda, continua sendo chamada por `POST /api/projecao` (RF02) e pela função
RPC da spec 013.

Os três componentes de RF03-RF05 já têm um branch condicional para "sem dado"
(`if (!saldoMesInicial)`, `if (dados.length === 0)`, `if (!horizonte12)`) — a
mudança é só de texto nessas mensagens já existentes, apontando para o botão
"Gerar projeção" da tela de Transações.

### Contratos (API / dados)

Nenhuma mudança de schema nem de payload. `GET /api/dashboard/fluxo-caixa`
mantém a mesma resposta (`{ comprometido_livre_por_mes, reserva }`, já sem
`fluxo_diario` desde a spec 015) — só deixa de ter efeito colateral de escrita.

### Integrações externas

Nenhuma.

## Dependências

- Spec 010 (`dashboard-reserva-fluxo-comprometido`) — origem do ADR-045,
  revertido por esta spec.
- Spec 013 (`materializacao-automatica-regras-dividas`) — gatilho de
  materialização automática que **permanece intacto**, citado aqui só para
  delimitar o que não muda.
- Spec 015 (`revisao-dashboard-proximo-mes`) — ajustou `garantirHorizonteMinimo`
  de 90 para 62 dias; esta spec torna esse ajuste irrelevante ao remover a
  chamada por completo.
- Specs 016/017 (`gerenciar-exclusao-projecoes`, `gerenciar-projecoes-pagina-dedicada`)
  — motivo prático que expôs o problema (limpeza manual sendo desfeita).

## Decisões técnicas (ADRs)

### ADR-A — Reversão do ADR-045: materialização automática removida do carregamento do dashboard (atende: RF01, RF02)
- **Contexto:** o ADR-045 do PRD fazia o dashboard materializar automaticamente
  até um horizonte mínimo (originalmente 90 dias, spec 010; ajustado a 62 dias,
  spec 015), para que o usuário nunca precisasse lembrar de gerar a projeção
  manualmente. Na prática, isso trouxe um efeito colateral indesejado: qualquer
  limpeza manual de `transactions` — via SQL direto ou via "Gerenciar
  projeções" (specs 016/017) — é desfeita automaticamente na próxima visita ao
  dashboard, porque o sistema não distingue "nunca materializado" de
  "materializado e apagado de propósito".
- **Decisão:** remover a chamada a `garantirHorizonteMinimo` de
  `GET /api/dashboard/fluxo-caixa`; a única forma de materializar passa a ser o
  clique explícito em "Gerar projeção" (RF02 do PRD) ou os gatilhos de CRUD de
  regra/dívida já cobertos pela spec 013 (não alterados aqui).
- **Motivo:** decisão explícita do usuário — prioriza previsibilidade e
  controle manual sobre a conveniência de nunca precisar clicar em um botão;
  também remove um efeito colateral de escrita numa rota `GET`, melhorando a
  semântica REST do endpoint.
- **Consequências:** o ADR-045 do PRD passa a ser lido como decisão
  histórica/substituída por esta (mesmo padrão de reversões anteriores, ex.:
  ADR-032, ADR-048). O usuário precisa lembrar de clicar em "Gerar projeção"
  após qualquer limpeza de dados ou periodicamente; os cards do dashboard
  passam a exibir mensagens claras de estado vazio pedindo essa ação
  (RF03-RF05).

## Riscos e trade-offs

- Usuário pode esquecer de gerar a projeção e ver o dashboard vazio por mais
  tempo do que gostaria → mitigação: mensagens de estado vazio explícitas
  (RF03-RF05) apontando a ação necessária.
- Nenhum risco de regressão em dados já materializados — a remoção é só do
  gatilho automático, não da lógica de materialização em si (que continua
  idempotente, RF02 do PRD).

## Critérios de aceitação

- [ ] (RF01) `GET /api/dashboard/fluxo-caixa` NÃO DEVE materializar nenhuma
      transação, mesmo quando não houver cobertura futura.
- [ ] (RF02) A única forma de materializar projeção DEVE continuar sendo
      "Gerar projeção" ou os gatilhos de regra/dívida da spec 013.
- [ ] (RF03) SE não houver saldo materializado para o mês exibido, ENTÃO
      `SaldoDestaqueCard` DEVE convidar o usuário a clicar em "Gerar projeção".
- [ ] (RF04) SE não houver dado no horizonte de "Comprometido vs. livre", ENTÃO
      o card DEVE convidar o usuário a clicar em "Gerar projeção".
- [ ] (RF05) SE não houver dado para "Reserva em 12 meses", ENTÃO o card DEVE
      convidar o usuário a clicar em "Gerar projeção".

## Plano de implementação

1. Remover a chamada a `garantirHorizonteMinimo` em
   `app/api/dashboard/fluxo-caixa/route.ts`.
2. Remover `garantirHorizonteMinimo`, `contarMesesEntre` e
   `MAX_MESES_PROJECAO` de `lib/actions/materializar-projecao.ts`.
3. Atualizar as mensagens de estado vazio em `SaldoDestaqueCard`,
   `ComprometidoLivreCard` e `ReservaDestaqueCard`.
4. Validação manual (lint + typecheck, sem testes automatizados nesta fase):
   apagar transações não pagas via "Gerenciar projeções", reabrir o dashboard
   e confirmar que elas não voltam sozinhas; conferir as novas mensagens de
   estado vazio.

## Skills relacionadas

- `.agents/skills/projecao-financeira/` — remove um gatilho de materialização;
  lógica de negócio mais arriscada do projeto, revisar com atenção redobrada.
- `.agents/skills/arquitetura/` — `GET /api/dashboard/fluxo-caixa` passa a ser
  uma rota de leitura pura, sem efeito colateral de escrita.
- `.agents/skills/convencoes/` — mensagens de estado vazio em português,
  diretas, sem jargão técnico.

## Checklist de autorrevisão da spec

- [x] Nenhum marcador `[NECESSITA CLARIFICAÇÃO]` pendente.
- [x] Todo RF é observável, testável e usa um padrão EARS.
- [x] Todo RF rastreia a uma história de usuário; todo critério rastreia a um RF.
- [x] "Fora do escopo" está preenchido.
- [x] RNF são mensuráveis (sem termos vagos) — herdados do PRD.
- [x] Critérios de aceitação são verificáveis.
- [x] Toda ADR tem motivo e alternativas descartadas.
- [x] A spec não contém código de produção (descreve o quê/porquê, não o como).
- [x] Sem complexidade não justificada (remoção pura, sem substituto
      automático novo, por decisão explícita do usuário).
