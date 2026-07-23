# Spec 013 — Materialização automática ao criar, reativar ou editar regras recorrentes e dívidas

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia.

| Campo | Valor |
|-------|-------|
| ID | 013 |
| Slug | `materializacao-automatica-regras-dividas` |
| Status | Concluída |
| Criada em | 2026-07-23 |
| Atualizada em | 2026-07-23 |
| Responsável | Lucas Kuhl |

## Objetivo

Hoje, quando o usuário cadastra uma regra recorrente ou dívida nova (ou reativa uma
pausada, ou edita o valor de uma existente), a projeção já materializada para meses
futuros **não** reflete essa mudança automaticamente — o usuário precisa apagar
transações projetadas e rodar "Gerar projeção" de novo. Esta feature faz a
materialização acompanhar essas mudanças automaticamente, sem exigir esse retrabalho
manual.

## Contexto

`garantirHorizonteMinimo` (ADR-045 do PRD) só materializa quando **nenhuma**
transação existe no mês mais distante do horizonte de 90 dias — um cheque global, não
por regra/dívida. Por isso, uma regra ou dívida nova criada depois que o horizonte já
está coberto por outras regras nunca é pega por esse mecanismo automático: suas
transações futuras só apareceriam se o usuário rodasse "Gerar projeção" manualmente
cobrindo os mesmos meses. O mesmo vale para uma regra/dívida reativada (ADR-009/038:
toggle `ativo`, sem exclusão) — enquanto esteve inativa, a materialização a ignorou
(RF02 do PRD filtra só `ativo = true`), deixando uma lacuna nos meses em que ficou
pausada. E editar o `valor_fixo`/`valor_parcela` de uma regra/dívida existente não
tem nenhum efeito sobre transações já materializadas e ainda não pagas — elas ficam
com o valor antigo até o usuário confirmar o pagamento uma a uma.

## Escopo

**Dentro do escopo**
- Ao criar uma `recurring_rule` ou `divida` ativa, materializar automaticamente suas
  transações do mês atual até o mês mais distante já materializado no banco
  (`MAX(mes_referencia)` de `transactions` com `origem = 'gerado'`).
- Ao reativar uma `recurring_rule` ou `divida` (`ativo: false → true`), aplicar o
  mesmo comportamento de catch-up até o horizonte já existente.
- Ao editar `valor_fixo` (regra `tipo_valor = fixo`) ou `valor_parcela` (dívida),
  atualizar o campo `valor` de toda `transaction` `pago = false` vinculada a essa
  regra/dívida com `mes_referencia >= mês atual`.
- Garantir atomicidade: se a materialização/atualização automática falhar, a
  criação/edição/reativação da regra ou dívida também é revertida (nada é salvo pela
  metade).
- Nunca materializar ou atualizar transação com `mes_referencia` anterior ao mês
  atual.

**Fora do escopo**
- `income_sources` (fontes de renda) — não fazem parte deste pedido; qualquer
  automação equivalente para fontes de renda fica para uma spec futura.
- Correção retroativa de lacunas já existentes antes desta spec (regras/dívidas já
  cadastradas com horizonte desalinhado) — o usuário continua podendo rodar "Gerar
  projeção" manualmente para esses casos específicos.
- Propagação de campos além do valor (`dia_vencimento`, `categoria_id`, `data_fim`)
  para transações já geradas — essas edições só valem para a próxima materialização.
- Suporte a `frequencia` não-mensal (`quinzenal`/`semanal`/`anual`) na materialização
  — gap pré-existente no produto, não relacionado a esta spec.
- Mudança de `tipo_valor` (`fixo` ↔ `variavel`) em uma regra existente — tratada como
  edição comum, sem propagação retroativa especial.

## Histórias de usuário

- **HU01** — Como usuário, quero que uma regra recorrente ou dívida nova e ativa já
  apareça nas projeções futuras automaticamente, para não precisar apagar e regerar a
  projeção toda vez que cadastro algo novo.
- **HU02** — Como usuário, quero que reativar uma regra ou dívida pausada preencha as
  transações futuras que ficaram faltando enquanto ela esteve inativa, para não
  perder cobertura na projeção.
- **HU03** — Como usuário, quero que editar o valor de uma regra fixa ou de uma
  dívida atualize automaticamente as transações futuras ainda não pagas, para o
  dashboard sempre refletir o valor correto sem eu precisar confirmar cada transação
  manualmente.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário autenticado (único usuário da V1) | Cadastra, reativa e edita regras recorrentes e dívidas |

## Requisitos Funcionais (EARS)

- **RF01** (HU01) — QUANDO o usuário cadastrar uma `recurring_rule` ou `divida` com
  `ativo = true`, o sistema DEVE materializar automaticamente as transações dessa
  regra/dívida do mês atual até o mês mais distante já materializado
  (`MAX(mes_referencia)` de `transactions` com `origem = 'gerado'`), seguindo a
  mesma lógica de valor fixo/variável do RF02/RF03 do PRD. _(evento)_
- **RF02** (HU01) — SE não existir nenhuma `transaction` com `origem = 'gerado'` no
  banco (nenhum horizonte materializado ainda), ENTÃO o sistema NÃO DEVE materializar
  nada automaticamente ao criar a regra/dívida. _(indesejado)_
- **RF03** (HU01) — SE a regra criada for `tipo_valor = variavel` e não houver
  histórico real associado, ENTÃO o sistema DEVE pular a materialização automática
  com aviso, sem falhar a criação da regra (mesmo comportamento do RF03/ADR-019 do
  PRD). _(indesejado)_
- **RF04** (HU02) — QUANDO uma `recurring_rule` ou `divida` for reativada
  (`ativo: false → true`), o sistema DEVE aplicar o mesmo comportamento de
  materialização automática do RF01/RF02/RF03. _(evento)_
- **RF05** (HU03) — QUANDO o usuário editar `valor_fixo` de uma `recurring_rule`
  `tipo_valor = fixo` ou `valor_parcela` de uma `divida`, o sistema DEVE atualizar o
  campo `valor` de toda `transaction` com `pago = false`, `origem = 'gerado'`,
  `mes_referencia >= mês atual` e o `recurring_rule_id`/`divida_id` correspondente,
  para o novo valor. _(evento)_
- **RF06** (HU01, HU02, HU03) — SE a materialização automática (RF01/RF04) ou a
  atualização de valor (RF05) falhar, ENTÃO o sistema DEVE reverter também a
  criação/edição/reativação da regra ou dívida, sem deixar nenhuma das duas partes
  salva. _(indesejado)_
- **RF07** (HU01, HU02, HU03) — O sistema NÃO DEVE materializar nem atualizar
  nenhuma `transaction` com `mes_referencia` anterior ao mês atual. _(ubíquo)_

## Requisitos Não-Funcionais

- Herda RNF01-05 do PRD (`.spec/prd.md`) — sem alvo novo de performance, dado o
  volume baixo de uso pessoal (RNF01).
- **RNF-A** — As operações de criar/reativar/editar valor de regra ou dívida com
  efeito colateral em `transactions` (RF01, RF04, RF05) DEVEM ser atômicas
  (tudo-ou-nada) a nível de banco de dados — não apenas "melhor esforço" no código
  da aplicação.

## Design técnico

Os Route Handlers de regras (`POST`/`PATCH /api/regras`) e dívidas
(`POST`/`PATCH /api/dividas`) passam a chamar uma função RPC do Postgres
(`supabase.rpc(...)`) em vez de fazer `insert`/`update` direto na tabela, **somente**
quando a operação for: criação com `ativo = true`, reativação (`ativo` muda para
`true`), ou edição de `valor_fixo`/`valor_parcela`. Dentro da função, em uma única
transação de banco:

1. Grava a regra/dívida (`insert` ou `update`).
2. Se criação/reativação (RF01/RF04): para cada mês do mês atual até o horizonte já
   materializado, insere a `transaction` correspondente se ainda não existir (mesma
   checagem de deduplicação do RF02 do PRD) — só para `tipo_valor = fixo` (ou
   dívidas, que não têm esse campo); regra `variavel` sem histórico real é pulada,
   sem interromper a transação de banco.
3. Se edição de valor (RF05): atualiza `valor` de toda `transaction` correspondente
   com `pago = false` e `mes_referencia >= mês atual`.

Edições que não envolvem `ativo` nem valor (nome, `dia_vencimento`, `categoria_id`,
`data_fim`) continuam pelo caminho atual (`update` simples, sem RPC).

**Trade-off aceito**: a lógica de geração de meses (hoje só em TypeScript,
`materializar-projecao.ts`) passa a ter uma segunda implementação equivalente em
PL/pgSQL para o caso de catch-up dentro da função RPC — duplicação aceita como custo
da atomicidade real (ver ADR-A).

### Contratos (API / dados)

Nenhuma mudança de schema (sem novas colunas/tabelas). Os Route Handlers existentes
(`app/api/regras/route.ts`, `app/api/regras/[id]/route.ts`,
`app/api/dividas/route.ts`, `app/api/dividas/[id]/route.ts`) passam a decidir, com
base no payload recebido e no registro atual (para `PATCH`), se a operação exige a
função RPC (criação ativa, reativação, ou mudança de valor) ou o caminho simples
atual — sem mudança no formato de request/response já usado pelo client
(`RecurringRuleInput`/`DividaInput`, spec 003/009).

### Integrações externas

Nenhuma — feature interna, sem serviço de terceiros. Requer criar a(s) função(ões)
RPC diretamente no Supabase (SQL Editor), fora do fluxo de migration automatizada —
mesmo padrão manual já usado para `ALTER TABLE` em specs anteriores (ADR-012/015/021).

## Dependências

- Spec 003 (`regras-fontes-tributos`) — schema e Route Handlers de `recurring_rules`.
- Spec 005 (`transacoes-projecao-dashboard`) — lógica de materialização e
  deduplicação (RF02/RF03 do PRD).
- Spec 009 (`dividas-compras`) — schema e Route Handlers de `dividas`.
- Spec 010 (`dashboard-reserva-fluxo-comprometido`) — `garantirHorizonteMinimo`/ADR-045,
  cujo cheque global de horizonte é o gap que esta spec complementa (sem substituí-lo).

## Decisões técnicas (ADRs)

### ADR-A — Função RPC no Postgres para atomicidade real (atende: RF06)
- **Contexto:** o Supabase (client JS) não oferece transação atômica nativa entre
  duas tabelas diferentes (regra/dívida + `transactions`) sem uma função no banco.
- **Decisão:** criar uma função RPC por entidade (`recurring_rules`, `dividas`),
  chamada explicitamente via `supabase.rpc(...)` a partir do Route Handler — nunca
  como trigger automático — que executa a gravação e o efeito colateral em
  `transactions` numa única transação de banco.
- **Motivo:** decisão explícita do usuário — é a única forma de garantir
  "tudo-ou-nada" de verdade; a alternativa (reverter manualmente em TypeScript se a
  materialização falhar) não é atômica de verdade (a própria reversão pode falhar).
- **Consequências:** introduz PL/pgSQL como uma segunda linguagem de regra de
  negócio no projeto (até aqui, 100% TypeScript em `lib/actions/`), com lógica de
  geração de meses duplicada entre `materializar-projecao.ts` e a função RPC — risco
  de divergência entre as duas implementações ao longo do tempo, aceito nesta spec.

### ADR-B — Horizonte de catch-up igual ao mês mais distante já materializado (atende: RF01, RF02, RF04)
- **Contexto:** era preciso decidir até quando materializar automaticamente uma
  regra/dívida nova ou reativada — um horizonte fixo (ex.: 90 dias) ou o mesmo
  horizonte que as demais regras/fontes já têm.
- **Decisão:** usa `MAX(mes_referencia)` de `transactions` com `origem = 'gerado'`
  como horizonte-alvo; se não houver nenhuma transação gerada ainda, não materializa
  nada automaticamente.
- **Motivo:** decisão explícita do usuário — iguala a cobertura de todas as
  regras/fontes/dívidas ativas, em vez de introduzir um segundo conceito de
  horizonte (fixo) além do já usado pelo dashboard (ADR-045).
- **Consequências:** se o usuário nunca gerou nenhuma projeção, cadastrar uma regra
  nova não materializa nada — comportamento consistente com o estado atual do
  produto (sem projeção, sem materialização).

### ADR-C — Propagação de edição restrita ao valor, sem tocar outros campos (atende: RF05, RF07)
- **Contexto:** era preciso decidir o alcance de "atualizar transações já geradas"
  ao editar uma regra/dívida — só o valor, ou qualquer campo relevante
  (`dia_vencimento`, `categoria_id`, `data_fim`).
- **Decisão:** só a edição de `valor_fixo`/`valor_parcela` propaga para transações
  não pagas com `mes_referencia >= mês atual`; demais campos só valem para a próxima
  materialização.
- **Motivo:** decisão explícita do usuário — mantém o escopo restrito ao problema
  relatado (valor desatualizado no dashboard), sem abrir uma sincronização geral de
  todos os campos.
- **Consequências:** se o usuário mudar `dia_vencimento` de uma regra, transações já
  geradas mantêm a data antiga até serem substituídas numa próxima materialização
  manual — aceito como comportamento esperado nesta spec.

## Riscos e trade-offs

- Duplicação de lógica de geração de meses entre TypeScript e PL/pgSQL (ADR-A) →
  mitigação: nenhuma automática nesta spec; revisão manual cuidadosa ao alterar
  qualquer uma das duas implementações, sinalizada na skill `projecao-financeira`.
- Lacunas de horizonte já existentes antes desta spec não são corrigidas
  automaticamente → mitigação: usuário continua podendo rodar "Gerar projeção"
  manualmente para regularizar casos antigos.
- Função RPC exige criação manual no Supabase (SQL Editor), fora do fluxo de
  migration automatizada → mitigação: mesmo padrão manual já aceito em specs
  anteriores (ADR-012/015/021 do PRD).

## Critérios de aceitação

- [ ] (RF01) QUANDO uma regra/dívida ativa e fixa for criada, as transações do mês
      atual até o mês mais distante já materializado DEVEM ser geradas
      automaticamente.
- [ ] (RF02) SE não houver nenhuma transação `gerado` no banco, ENTÃO criar uma
      regra/dívida NÃO DEVE gerar nenhuma transação automaticamente.
- [ ] (RF03) SE a regra criada for variável e sem histórico, ENTÃO a materialização
      automática DEVE ser pulada com aviso, sem falhar a criação da regra.
- [ ] (RF04) QUANDO uma regra/dívida for reativada, as transações que faltaram
      enquanto esteve inativa DEVEM ser preenchidas até o mesmo horizonte.
- [ ] (RF05) QUANDO `valor_fixo`/`valor_parcela` for editado, toda transação futura
      não paga dessa regra/dívida DEVE refletir o novo valor.
- [ ] (RF06) SE a materialização/atualização automática falhar, ENTÃO a
      regra/dívida NÃO DEVE ser salva (nem criada, nem editada, nem reativada).
- [ ] (RF07) Nenhuma transação com `mes_referencia` anterior ao mês atual DEVE ser
      criada ou atualizada por esta feature.

## Plano de implementação

1. Escrever a(s) função(ões) RPC no Supabase (SQL Editor) para `recurring_rules` e
   `dividas`, cobrindo criação/reativação (catch-up) e edição de valor (propagação),
   dentro de uma única transação por chamada.
2. Atualizar `lib/actions/regras.ts`/`lib/actions/dividas.ts` para chamar a RPC
   quando a operação for criação ativa, reativação, ou edição de valor; manter o
   caminho `insert`/`update` simples para os demais casos.
3. Tratar o erro da RPC nos Route Handlers, propagando uma mensagem tratável pela UI
   (toast), sem expor detalhes internos do Postgres (skill `convencoes`).
4. Validação manual (lint + typecheck, sem testes automatizados nesta fase): criar
   regra/dívida com horizonte já materializado por outra regra, reativar uma
   pausada, editar valor de uma existente, e conferir a projeção/dashboard sem
   precisar apagar nada.

## Skills relacionadas

- `.agents/skills/database/` — nova função RPC no Supabase, criada manualmente
  (SQL Editor), fora do fluxo de migration automatizada.
- `.agents/skills/projecao-financeira/` — lógica de materialização duplicada em
  PL/pgSQL; regra de negócio mais arriscada do projeto, revisar com atenção redobrada.
- `.agents/skills/arquitetura/` — Route Handlers continuam sendo o único ponto de
  mutation; a RPC é chamada de dentro deles, não substitui o padrão (ADR-004 do PRD).
- `.agents/skills/seguranca/` — a função RPC precisa respeitar RLS/`user_id` da
  mesma forma que as queries via client já fazem.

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
- [x] Sem complexidade não justificada (propagação restrita ao valor, sem
      sincronizar todos os campos, por decisão explícita do usuário).
