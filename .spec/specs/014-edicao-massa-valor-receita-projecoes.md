# Spec 014 — Edição em massa do valor de receita nas projeções

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia.

| Campo | Valor |
|-------|-------|
| ID | 014 |
| Slug | `edicao-massa-valor-receita-projecoes` |
| Status | Concluída |
| Criada em | 2026-07-23 |
| Atualizada em | 2026-07-23 |
| Responsável | Lucas Kuhl |

## Objetivo

Hoje, corrigir o valor de uma receita projetada exige confirmar o pagamento
(`marcarComoPaga`) transação por transação — não há como ajustar de uma vez o valor
de várias receitas futuras já materializadas quando, por exemplo, o usuário sabe que
sua renda vai mudar nos próximos meses. Esta feature permite editar em massa o valor
de receitas projetadas (ainda não pagas) de uma fonte de renda (ou de um cenário) num
intervalo de meses, com o dashboard refletindo a mudança automaticamente.

## Contexto

`marcarComoPaga` ([transacoes.ts](src/lib/actions/transacoes.ts), spec 005/012) é hoje
o único caminho para alterar o `valor`/`valor_liquido` de uma `transaction`, e ele
sempre marca `pago = true` — não existe edição de uma transação que continua como
projeção. A tela de Transações ([page.tsx](src/app/(dashboard)/transacoes/page.tsx))
também só mostra um mês por vez, então mesmo se a edição existisse, não haveria como
aplicá-la a vários meses de uma vez sem trocar de mês repetidamente. `transactions`
já guarda `fonte_tipo` (spec 012), que diz se a receita é `nota_fiscal` (líquido
calculado por `pj_tax_config`) ou `outro`/`clt` (líquido informado manualmente) — essa
mesma informação orienta como recalcular o líquido em massa.

## Escopo

**Dentro do escopo**
- Selecionar, para a edição em massa: uma fonte de renda cadastrada **ou** a opção
  "Cenário (sem fonte)", e um intervalo de meses (mês inicial e final).
- Mostrar quantas transações serão afetadas antes de confirmar a aplicação.
- Ao confirmar, atualizar `valor` de toda `transaction` com `tipo = 'receita'`,
  `origem = 'gerado'`, `pago = false`, `mes_referencia` dentro do intervalo (e
  `>= mês atual`) e `income_source_id` correspondente à fonte escolhida (ou
  `income_source_id IS NULL` para "Cenário").
- Recalcular `valor_liquido` automaticamente (via `pj_tax_config` vigente no
  `mes_referencia` de cada transação) para as que tiverem `fonte_tipo = 'nota_fiscal'`
  (ou `null`, transação anterior à spec 012).
- Usar um `valor_liquido` informado no formulário (igual para todas as transações do
  lote) para as que tiverem `fonte_tipo` `outro`/`clt`.
- Garantir atomicidade: se qualquer transação do lote falhar, nenhuma é atualizada.
- Atualizar automaticamente os dados exibidos no dashboard/tela de transações após a
  edição em massa (sem exigir reload manual).

**Fora do escopo**
- Edição em massa de despesas — só receita, conforme pedido.
- Transações já pagas (`pago = true`) ou com `mes_referencia` anterior ao mês atual.
- Ajuste percentual/incremento sobre o valor atual — só valor fixo igual para todas
  as transações selecionadas.
- Seleção livre de linhas por checkbox sem filtro de fonte/intervalo — fica para uma
  spec futura, se necessário.
- Alterar `valor_projetado` das transações afetadas (ADR-027 do PRD: nunca
  sobrescrito por nenhuma operação posterior).

## Histórias de usuário

- **HU01** — Como usuário, quero editar de uma vez o valor de várias transações de
  receita projetadas de uma fonte (ou cenário) num intervalo de meses, para não
  precisar confirmar pagamento uma a uma quando minha renda esperada muda.
- **HU02** — Como usuário, quero ver quantas transações serão afetadas antes de
  confirmar a edição em massa, para não alterar mais meses do que pretendia.
- **HU03** — Como usuário, quero que o dashboard e a tela de transações reflitam os
  novos valores assim que a edição em massa terminar, sem precisar recarregar a
  página manualmente.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário autenticado (único usuário da V1) | Seleciona fonte/cenário + intervalo e aplica a edição em massa |

## Requisitos Funcionais (EARS)

- **RF01** (HU01) — O sistema DEVE permitir escolher, para a edição em massa, uma
  fonte de renda cadastrada ou a opção "Cenário (sem fonte)", e um intervalo de meses
  (mês inicial e mês final). _(ubíquo)_
- **RF02** (HU02) — QUANDO o usuário definir a fonte/cenário e o intervalo de meses,
  o sistema DEVE exibir a quantidade de transações de receita não pagas que serão
  afetadas, antes de qualquer confirmação. _(evento)_
- **RF03** (HU01) — QUANDO o usuário confirmar a edição em massa, o sistema DEVE
  atualizar `valor` de toda `transaction` com `tipo = 'receita'`,
  `origem = 'gerado'`, `pago = false`, `mes_referencia` no intervalo selecionado (e
  `>= mês atual`) e `income_source_id` correspondente (ou `null` para "Cenário"),
  para o novo valor bruto informado. _(evento)_
- **RF04** (HU01) — QUANDO uma transação afetada tiver `fonte_tipo = 'nota_fiscal'`
  (ou `null`), o sistema DEVE recalcular `valor_liquido` a partir da `pj_tax_config`
  vigente no `mes_referencia` daquela transação especificamente — vigências
  diferentes dentro do mesmo lote são tratadas corretamente, cada uma com a sua.
  _(evento)_
- **RF05** (HU01) — QUANDO uma transação afetada tiver `fonte_tipo` `outro` ou `clt`,
  o sistema DEVE usar o `valor_liquido` informado no formulário de edição em massa
  (o mesmo valor para todas as transações desse tipo no lote). _(evento)_
- **RF06** (HU01) — SE houver ao menos uma transação selecionada com `fonte_tipo`
  diferente de `nota_fiscal`/`null` e o formulário não informar `valor_liquido`,
  ENTÃO o sistema DEVE recusar a operação inteira com erro, sem atualizar nenhuma
  transação. _(indesejado)_
- **RF07** (HU01) — SE qualquer transação do lote falhar ao ser atualizada, ENTÃO o
  sistema DEVE reverter todas as atualizações já aplicadas nesse lote (tudo ou nada).
  _(indesejado)_
- **RF08** (HU01) — O sistema NÃO DEVE atualizar transação com `pago = true` nem com
  `mes_referencia` anterior ao mês atual, mesmo que caia dentro do intervalo
  selecionado. _(ubíquo)_
- **RF09** (HU01) — O sistema NÃO DEVE alterar `valor_projetado` das transações
  afetadas pela edição em massa. _(ubíquo)_
- **RF10** (HU03) — QUANDO a edição em massa for concluída com sucesso, o sistema
  DEVE atualizar os dados exibidos no dashboard e na tela de transações para
  refletir os novos valores, sem exigir reload manual da página. _(evento)_

## Requisitos Não-Funcionais

- Herda RNF01-05 do PRD — sem alvo novo de performance, dado o volume baixo de uso
  pessoal (RNF01).
- **RNF-A** — A atualização em massa (RF03-RF07) DEVE ser atômica (tudo-ou-nada) a
  nível de banco de dados, mesmo padrão de exigência da spec 013 (RNF-A).

## Design técnico

A tela de Transações ganha uma nova ação ("Editar receita em massa") que abre um
formulário com: seletor de fonte (fontes de renda cadastradas + opção "Cenário, sem
fonte"), mês inicial, mês final, novo valor bruto, e um campo opcional de novo valor
líquido (exigido pelo backend só se houver transação `outro`/`clt` no lote).

O fluxo tem duas etapas:
1. **Prévia (leitura)**: com fonte/cenário + intervalo preenchidos, o sistema conta
   quantas transações elegíveis existem (RF02) e exibe antes de habilitar a
   confirmação.
2. **Confirmação (escrita)**: dispara a atualização em massa via uma função RPC do
   Postgres (mesmo padrão de atomicidade da spec 013, ADR-A) — dentro da mesma
   transação de banco, para cada transação elegível: se `fonte_tipo = 'nota_fiscal'`
   (ou `null`), recalcula `valor_liquido` consultando a `pj_tax_config` vigente no
   `mes_referencia` daquela linha (reaproveitando a mesma lógica de
   `calcular-receita-liquida.ts`, portada para a função); caso contrário, aplica o
   `valor_liquido` informado no payload.

Após sucesso, o client invalida as queries de `transacoes` e `projecao`/dashboard
(mesmo padrão já usado por `useMarcarComoPaga`/`useGerarProjecao`, RF10).

### Contratos (API / dados)

Nenhuma mudança de schema. Dois novos endpoints em `app/api/transacoes/`:

```
GET /api/transacoes/receita-em-massa/preview
  ?income_source_id=<uuid>|cenario&mes_inicio=YYYY-MM&mes_fim=YYYY-MM
  → { quantidade: number }

PATCH /api/transacoes/receita-em-massa
  body: {
    income_source_id: string | null,   // null = "Cenário (sem fonte)"
    mes_inicio: string,                // "YYYY-MM"
    mes_fim: string,                   // "YYYY-MM"
    valor: number,                     // novo valor bruto, aplicado a todas
    valor_liquido?: number,            // obrigatório se houver transação outro/clt no lote
  }
  → { transacoes_atualizadas: number }
```

### Integrações externas

Nenhuma — feature interna. Requer criar a função RPC no Supabase (SQL Editor), fora
do fluxo de migration automatizada — mesmo padrão manual da spec 013.

## Dependências

- Spec 005 (`transacoes-projecao-dashboard`) — `marcarComoPaga`, invalidação de
  queries, cenário (ADR-017).
- Spec 012 (`fontes-renda-clt-outros`) — coluna `fonte_tipo`, lógica de branch
  nota_fiscal vs. outro/clt.
- Spec 013 (`materializacao-automatica-regras-dividas`) — padrão de função RPC para
  atomicidade (ADR-A), reaproveitado aqui numa função própria (lógica diferente:
  atualização em lote, não criação/materialização).

## Decisões técnicas (ADRs)

### ADR-A — Função RPC dedicada para atomicidade do lote (atende: RF07)
- **Contexto:** a edição em massa pode afetar dezenas de transações, cada uma com
  seu próprio recálculo de `valor_liquido` (vigência pode variar por mês) — uma
  falha no meio do lote não pode deixar parte atualizada e parte não.
- **Decisão:** função RPC própria (`supabase.rpc(...)`), reaproveitando o mesmo
  padrão de atomicidade via função Postgres já adotado na spec 013 (ADR-A), mas com
  lógica distinta (UPDATE em lote com recálculo por vigência, não INSERT de
  materialização).
- **Motivo:** decisão explícita do usuário — mesma exigência de "tudo ou nada" já
  aplicada à spec 013; o Supabase (client JS) não garante atomicidade nativa entre
  múltiplas linhas com regras de cálculo diferentes por linha.
- **Consequências:** mais uma função PL/pgSQL no projeto, com a mesma lógica de
  `calcular-receita-liquida.ts` portada/duplicada para o banco — mesmo trade-off já
  aceito na spec 013.

### ADR-B — "Cenário" representado como `income_source_id IS NULL`, sem nova coluna (atende: RF01)
- **Contexto:** transações de cenário (ADR-017 do PRD) não têm fonte cadastrada;
  era preciso decidir como oferecê-las como opção selecionável na edição em massa.
- **Decisão:** a opção "Cenário (sem fonte)" no seletor filtra
  `income_source_id IS NULL` diretamente, sem introduzir nenhuma coluna ou tabela
  nova para representá-la.
- **Motivo:** reaproveita o modelo de dados já existente (ADR-017); cenário continua
  sem persistência própria.
- **Consequências:** se o usuário rodou cenários diferentes (nota fiscal num mês,
  CLT/Outro noutro) dentro do mesmo intervalo selecionado, o lote pode misturar
  `fonte_tipo` diferentes — tratado corretamente pelo branch por linha do RF04/RF05,
  sem exigir seleção adicional.

### ADR-C — `valor_projetado` nunca tocado pela edição em massa (atende: RF09)
- **Contexto:** `valor_projetado` guarda a estimativa original de uma transação
  gerada por regra/fonte variável (ADR-027 do PRD), usada para medir divergência
  entre estimativa e valor real.
- **Decisão:** a edição em massa atualiza só `valor`/`valor_liquido`, nunca
  `valor_projetado`.
- **Motivo:** ADR-027 já estabelece que esse campo nunca é sobrescrito por nenhuma
  operação posterior — manter a mesma regra aqui evita uma exceção pontual.
- **Consequências:** a métrica de divergência (spec 007) continua comparando a
  estimativa original mesmo depois de uma edição em massa — comportamento esperado.

## Riscos e trade-offs

- Lote misto (`nota_fiscal` + `outro`/`clt` no mesmo intervalo de "Cenário") exige
  que o usuário sempre informe `valor_liquido` no formulário, mesmo que só parte do
  lote precise dele → mitigação: erro claro (RF06) explicando que o campo é
  obrigatório quando há transação não-nota-fiscal no lote selecionado.
- Duplicação da lógica de `calcular-receita-liquida.ts` em PL/pgSQL (mesmo trade-off
  da spec 013) → mitigação: revisão manual cuidadosa ao alterar qualquer uma das
  duas implementações (skill `projecao-financeira`).

## Critérios de aceitação

- [ ] (RF01) O sistema DEVE permitir selecionar fonte de renda ou "Cenário" mais um
      intervalo de meses para a edição em massa.
- [ ] (RF02) QUANDO fonte/cenário e intervalo forem definidos, o sistema DEVE
      mostrar a quantidade de transações afetadas antes da confirmação.
- [ ] (RF03) QUANDO confirmado, o sistema DEVE atualizar `valor` de todas as
      transações elegíveis (receita, não paga, gerada, no intervalo, mês atual em
      diante) da fonte/cenário escolhido.
- [ ] (RF04) Transações `nota_fiscal` (ou `fonte_tipo` nulo) no lote DEVEM ter
      `valor_liquido` recalculado pela vigência do próprio `mes_referencia`.
- [ ] (RF05) Transações `outro`/`clt` no lote DEVEM usar o `valor_liquido`
      informado no formulário.
- [ ] (RF06) SE houver transação não-nota-fiscal no lote sem `valor_liquido`
      informado, ENTÃO a operação inteira DEVE ser recusada.
- [ ] (RF07) SE qualquer transação do lote falhar, ENTÃO nenhuma transação do lote
      DEVE ficar atualizada.
- [ ] (RF08) Nenhuma transação paga ou de mês anterior ao atual DEVE ser alterada.
- [ ] (RF09) `valor_projetado` das transações afetadas NÃO DEVE mudar.
- [ ] (RF10) Após a edição em massa, o dashboard e a tela de transações DEVEM
      refletir os novos valores sem reload manual.

## Plano de implementação

1. Escrever a função RPC no Supabase (SQL Editor) para a atualização em massa,
   reaproveitando a lógica de `calcular-receita-liquida.ts` portada para PL/pgSQL.
2. Criar os endpoints `GET /api/transacoes/receita-em-massa/preview` e
   `PATCH /api/transacoes/receita-em-massa`, com schema zod compartilhado
   form↔Route Handler (skill `tecnologias/forms`).
3. Criar o componente de dialog "Editar receita em massa" na tela de Transações,
   com a etapa de prévia (contagem) antes de habilitar a confirmação.
4. Invalidar as queries de `transacoes` e `projecao`/dashboard após sucesso, mesmo
   padrão de `invalidarTudo` já usado em `use-transacoes.ts`.
5. Validação manual (lint + typecheck, sem testes automatizados nesta fase): editar
   em massa uma fonte nota fiscal cruzando uma troca de vigência, uma fonte
   CLT/Outro, e um cenário, conferindo o dashboard atualizado sem reload.

## Skills relacionadas

- `.agents/skills/database/` — nova função RPC no Supabase, criada manualmente.
- `.agents/skills/projecao-financeira/` — recálculo de valor líquido por vigência
  duplicado em PL/pgSQL; regra de negócio mais arriscada do projeto.
- `.agents/skills/tecnologias/forms/` — schema zod compartilhado do novo formulário
  de edição em massa.
- `.agents/skills/tecnologias/tanstack/` — invalidação de queries após a mutation
  (RF10).
- `.agents/skills/arquitetura/` — mutation via Route Handler, RPC chamada de dentro
  dele (não substitui o padrão de mutation existente).

## Checklist de autorrevisão da spec

- [x] Nenhum marcador `[NECESSITA CLARIFICAÇÃO]` pendente.
- [x] Todo RF é observável, testável e usa um padrão EARS.
- [x] Todo RF rastreia a uma história de usuário; todo critério rastreia a um RF.
- [x] "Fora do escopo" está preenchido.
- [x] RNF são mensuráveis (sem termos vagos) — herdados do PRD, mais a exigência
      explícita de atomicidade (RNF-A).
- [x] Critérios de aceitação são verificáveis.
- [x] Toda ADR tem motivo e alternativas descartadas.
- [x] A spec não contém código de produção (descreve o quê/porquê, não o como).
- [x] Sem complexidade não justificada (seleção livre por checkbox e ajuste
      percentual ficaram fora do escopo por decisão explícita do usuário).
