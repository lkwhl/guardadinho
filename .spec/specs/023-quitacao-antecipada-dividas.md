# Spec 023 — Quitação antecipada de dívidas com recálculo de parcelas

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia.

| Campo | Valor |
|-------|-------|
| ID | 023 |
| Slug | `quitacao-antecipada-dividas` |
| Status | Concluída |
| Criada em | 2026-07-27 |
| Atualizada em | 2026-07-27 |
| Responsável | Lucas Kuhl |

## Objetivo

O usuário PJ do Guardadinho já cadastra dívidas com parcela fixa e quantidade total
definida (spec 009), mas hoje não tem como abater um valor maior que a parcela do mês e
reduzir o saldo total antecipadamente. Esta spec permite declarar, ao pagar uma parcela
(ou diretamente na tela de Dívidas), um valor que abate o saldo restante da dívida, com
recálculo das parcelas futuras.

## Contexto

`dividas` modela cada dívida com `valor_parcela` fixo e `quantidade_parcelas` total; o
saldo restante é sempre derivado (`parcelas_restantes × valor_parcela`, ADR-003 da spec
009), nunca uma coluna própria. `transactions` já materializa as parcelas futuras via
`divida_id` (spec 009) e a função RPC `fn_upsert_divida` (spec 013) já demonstra o
padrão de atualizar `valor_parcela` e propagar o novo valor para toda `transaction`
`pago = false`/`mes_referencia >= mês atual` vinculada, numa única transação de banco
atômica. O diálogo `ConfirmarPagamentoDialog` já permite editar o `valor` de uma
transação antes de confirmar o pagamento. Nenhum desses fluxos, porém, considera hoje
que o valor pago possa ser **maior** que a parcela projetada e usar o excedente para
reduzir o compromisso total da dívida.

## Escopo

**Dentro do escopo**
- Ao confirmar o pagamento de uma transação vinculada a uma dívida ativa, opção
  (sempre disponível) de habilitar quitação antecipada: o valor informado no diálogo é
  o valor total pago (parcela + excedente); o excedente abate o saldo restante da
  dívida.
- Ação independente de quitação antecipada na tela de Dívidas, para uma dívida ativa,
  sem exigir o pagamento de uma transação específica.
- Duas estratégias de recálculo das parcelas restantes, à escolha do usuário, quando
  sobra saldo após o abatimento: manter o valor da parcela (recalcula a quantidade) ou
  manter a quantidade de parcelas (recalcula o valor).
- Prévia do novo plano (nova quantidade de parcelas e novo valor de parcela) antes de o
  usuário confirmar.
- Quitação total imediata (sem pedir estratégia) quando o valor declarado cobrir 100%
  do saldo restante.
- Ajuste atômico das `transactions` futuras não pagas da dívida (atualização de valor e
  exclusão das que excederem a nova quantidade) e do próprio registro da dívida.

**Fora do escopo**
- Histórico ou auditoria de quitações antecipadas (quando/quanto foi abatido) — só o
  estado recalculado (valor_parcela, quantidade_parcelas, transactions ajustadas) é
  mantido, mesmo espírito do ADR-003 da spec 009.
- Quitação antecipada de dívidas inativas (`ativo = false`) — indisponível nesta versão.
- Parcela final com valor diferente das demais ("parcela residual") — toda parcela
  restante recalculada recebe o mesmo valor uniforme.
- Qualquer mudança no cálculo de juros — dívidas continuam sem juros (ADR-001 da spec
  009), inalterado por esta spec.
- Simulação de Compras (spec 009) — não relacionada a esta feature.
- Alteração do fluxo de materialização automática ao criar/reativar/editar regras e
  dívidas já existente (spec 013) além do necessário para propagar o novo valor/
  quantidade recalculados.

## Histórias de usuário

- **HU01** — Como usuário, quero declarar, ao confirmar o pagamento de uma parcela de
  dívida, que paguei mais que o valor da parcela, para que o excedente abata o saldo
  total da dívida.
- **HU02** — Como usuário, quero também poder quitar uma dívida antecipadamente pela
  tela de Dívidas, sem precisar estar pagando uma parcela específica no mês.
- **HU03** — Como usuário, quero escolher se a quitação antecipada mantém o valor da
  parcela (reduzindo a quantidade) ou mantém a quantidade de parcelas (reduzindo o
  valor de cada uma), para adaptar o resultado ao que faz mais sentido para mim.
- **HU04** — Como usuário, quero ver uma prévia do novo plano de parcelas antes de
  confirmar a quitação antecipada, para conferir o resultado antes de aplicar.
- **HU05** — Como usuário, quero que, se o valor declarado cobrir todo o saldo
  restante, a dívida seja quitada na hora, sem precisar escolher uma estratégia de
  recálculo.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário autenticado (único usuário da V1) | Declara valores de quitação antecipada e escolhe a estratégia de recálculo |

## Requisitos Funcionais (EARS)

- **RF01** (HU01) — QUANDO o usuário confirmar o pagamento de uma transação vinculada a
  uma dívida ativa com a quitação antecipada habilitada, o sistema DEVE calcular o
  excedente (valor informado − valor da parcela vigente da dívida) e usá-lo para abater
  o saldo restante da dívida. _(evento)_
- **RF02** (HU02) — SE a dívida estiver inativa (`ativo = false`), ENTÃO o sistema NÃO
  DEVE permitir habilitar quitação antecipada para ela, em nenhum dos dois pontos de
  entrada. _(indesejado)_
- **RF03** (HU05) — SE o valor declarado (via transação ou via tela de Dívidas) for
  maior ou igual ao saldo restante total da dívida, ENTÃO o sistema DEVE quitar a
  dívida imediatamente, sem solicitar estratégia de recálculo, e excluir as
  `transactions` futuras geradas e não pagas dessa dívida. _(indesejado)_
- **RF04** (HU03) — O sistema DEVE oferecer duas estratégias de recálculo quando restar
  saldo após o abatimento: manter o valor da parcela ou manter a quantidade de parcelas
  restantes. _(ubíquo)_
- **RF05** (HU03) — SE a estratégia escolhida for "manter valor da parcela", ENTÃO o
  sistema DEVE calcular a nova quantidade de parcelas restantes arredondando para cima
  o saldo restante dividido pelo valor da parcela vigente, e recalcular um novo valor de
  parcela uniforme dividindo o saldo restante pela nova quantidade. _(evento)_
- **RF06** (HU03) — SE a estratégia escolhida for "manter quantidade de parcelas",
  ENTÃO o sistema DEVE manter a quantidade de parcelas restantes vigente e recalcular
  um novo valor de parcela uniforme dividindo o saldo restante por essa quantidade.
  _(evento)_
- **RF07** (HU04) — O sistema DEVE exibir uma prévia com a nova quantidade de parcelas
  e o novo valor de parcela calculados (RF05/RF06) antes de o usuário confirmar a
  quitação antecipada. _(ubíquo)_
- **RF08** — QUANDO uma quitação antecipada com recálculo (RF05/RF06) for confirmada, o
  sistema DEVE atualizar o valor de toda `transaction` com `pago = false`,
  `origem = 'gerado'` e `mes_referencia` maior ou igual ao mês atual vinculada à dívida
  para o novo valor uniforme, e excluir as que excederem a nova quantidade de parcelas
  restantes. _(evento)_
- **RF09** — O sistema DEVE atualizar `quantidade_parcelas` da dívida para refletir o
  novo total (parcelas já pagas mais as parcelas restantes recalculadas), mantendo
  consistente o critério de dívida quitada (RF06 da spec 009). _(ubíquo)_
- **RF10** (HU02) — O sistema DEVE permitir declarar um valor de quitação antecipada
  diretamente na tela de Dívidas, para uma dívida ativa, sem exigir o pagamento de uma
  transação específica. _(ubíquo)_
- **RF11** (HU02) — QUANDO a quitação antecipada ocorrer pela tela de Dívidas (RF10), o
  sistema NÃO DEVE marcar nenhuma transação como paga — apenas abater o saldo e ajustar
  as parcelas futuras não pagas (RF08/RF09). _(evento)_
- **RF12** — SE o valor declarado de quitação antecipada for menor ou igual a zero,
  ENTÃO o sistema DEVE recusar a operação. _(indesejado)_
- **RF13** — A quitação antecipada e o recálculo de parcelas (RF01, RF03, RF05, RF06,
  RF08, RF09), incluindo a confirmação de pagamento da transação quando aplicável
  (RF01), DEVEM ser aplicados atomicamente — tudo-ou-nada. _(ubíquo)_

## Requisitos Não-Funcionais

- **RNF01** — Toda entrada de quitação antecipada (valor, estratégia, transação
  associada) DEVE validar via zod, mesma camada única de validação do restante do
  projeto (PRD RNF02).
- **RNF02** — A operação DEVE operar sob as mesmas policies de RLS por `user_id` já
  vigentes em `dividas`/`transactions` — nenhuma policy especial.
- **RNF03** — A atomicidade exigida pelo RF13 DEVE ser garantida a nível de banco de
  dados (função RPC), não apenas "melhor esforço" no código da aplicação — mesmo
  padrão RNF-A/ADR-A da spec 013.

## Design técnico

- Nova função RPC `fn_quitar_antecipadamente_divida`, seguindo o padrão de
  `fn_upsert_divida` (spec 013): recebe `divida_id`, `valor_abatido`, `estrategia`
  opcional (`'manter_valor_parcela' | 'manter_quantidade_parcelas'`, obrigatória exceto
  em quitação total) e `transacao_id` opcional (presente quando chamada a partir do
  diálogo de pagamento). Dentro de uma única transação de banco:
  1. Bloqueia a linha da dívida e calcula o saldo restante vigente
     (`parcelas_restantes × valor_parcela`).
  2. Se `valor_abatido ≥ saldo restante` (RF03): marca a dívida quitada
     (`quantidade_parcelas = parcelas_pagas` [+1 se houver `transacao_id`]) e exclui as
     `transactions` futuras geradas e não pagas.
  3. Caso contrário, aplica a fórmula da estratégia informada (RF05/RF06), atualiza
     `valor_parcela`/`quantidade_parcelas` da dívida e ajusta as `transactions`
     futuras não pagas (RF08).
  4. Se `transacao_id` foi informado, marca essa transação como paga com o valor
     declarado (reaproveitando o mesmo campo `valor` de `marcarComoPaga`, spec 005).
- `ConfirmarPagamentoDialog` (`components/transacoes/`) ganha, quando a transação tem
  `divida_id`, um checkbox "Isso inclui quitação antecipada" que revela a escolha de
  estratégia e a prévia (RF07); ao submeter, chama o endpoint novo em vez do fluxo atual
  de `marcarComoPaga` quando habilitado.
- Nova ação/diálogo na tela de Dívidas (`app/(dashboard)/dividas/`) para quitação
  antecipada standalone (RF10/RF11), disponível só quando `ativo = true` (RF02),
  chamando o mesmo endpoint sem `transacao_id`.
- A prévia (RF07) é calculada no client, em TypeScript, com a mesma fórmula aritmética
  simples do RF05/RF06 — sem chamada de rede adicional de "simulação" (ver ADR-005).

### Contratos (API / dados)

Nenhuma nova tabela/coluna. `POST /api/dividas/[id]/quitacao-antecipada`:

```json
// Request
{ "valor": 1000.00, "estrategia": "manter_quantidade_parcelas", "transacao_id": "uuid" }

// Response (quitação parcial)
{
  "divida": { "...": "DividaComStatus atualizada (spec 009)" },
  "plano": { "quantidade_parcelas_restantes": 3, "valor_parcela": 91.67 }
}

// Response (quitação total, valor >= saldo restante)
{ "divida": { "...": "DividaComStatus com quitada: true" } }
```

`estrategia` é obrigatória quando `valor < saldo_restante`; ignorada (pode ser omitida)
quando o valor cobre a quitação total. `transacao_id` é omitido quando a chamada vem da
tela de Dívidas (RF10/RF11).

### Integrações externas

Nenhuma — mesma superfície das specs 009/013 (Supabase Postgres + Auth + RLS).

## Dependências

- Spec 009 (`009-dividas-compras.md`) — schema de `dividas`, `divida_id` em
  `transactions`, derivação de quitada (ADR-003).
- Spec 013 (`013-materializacao-automatica-regras-dividas.md`) — padrão de função RPC
  atômica (`fn_upsert_divida`) e de propagação de valor para transações futuras não
  pagas, reaproveitado por esta spec.
- Spec 005 (`005-transacoes-projecao-dashboard.md`) — fluxo de confirmação de pagamento
  (`marcarComoPaga`) reaproveitado quando há `transacao_id`.
- `.agents/skills/database/` — nova função RPC, criação manual (SQL Editor).
- `.agents/skills/projecao-financeira/` — lógica de recálculo de parcelas.

## Decisões técnicas (ADRs)

### ADR-001 — Função RPC dedicada para quitação antecipada (atende: RF13)
- **Contexto:** a operação toca a dívida e potencialmente várias `transactions`
  (atualização e exclusão) e, quando aplicável, a própria confirmação de pagamento —
  exige atomicidade real entre múltiplas tabelas.
- **Decisão:** criar `fn_quitar_antecipadamente_divida`, chamada explicitamente via
  `supabase.rpc(...)`, nunca como trigger — mesmo padrão do ADR-A da spec 013.
- **Motivo:** reaproveita um padrão já validado no projeto; o client Supabase não
  garante transação atômica multi-tabela sem uma função de banco.
- **Consequências:** mais uma função PL/pgSQL no domínio de dívidas, ao lado de
  `fn_upsert_divida`.

### ADR-002 — Parcelas recalculadas sempre uniformes, sem parcela residual (atende: RF05, RF06)
- **Contexto:** era preciso decidir como tratar o resto de arredondamento ao dividir o
  saldo restante entre as parcelas recalculadas.
- **Decisão:** em ambas as estratégias, todas as parcelas restantes recebem o mesmo
  valor uniforme, aceitando uma pequena diferença de centavos entre a soma das
  parcelas e o saldo restante exato.
- **Motivo:** decisão explícita do usuário — evita introduzir o conceito de "parcela
  final diferente" e mantém compatibilidade com o campo único `valor_parcela` já
  existente em `dividas` (spec 009), sem exigir valor individual por transação.
- **Consequências:** a soma exata das parcelas recalculadas pode divergir do saldo
  restante em poucos centavos; aceito como simplificação.

### ADR-003 — Sem histórico de quitações antecipadas (atende: escopo)
- **Contexto:** era preciso decidir se cada quitação antecipada vira um registro
  consultável depois (quando/quanto foi abatido).
- **Decisão:** nenhuma tabela/coluna nova para esse histórico — só o estado atual
  recalculado (`valor_parcela`, `quantidade_parcelas`, `transactions` ajustadas) é
  mantido.
- **Motivo:** decisão explícita do usuário, mesmo espírito do ADR-003 da spec 009—
  evita duplicar dados/fontes de verdade sem um caso de uso definido de "consultar
  depois".
- **Consequências:** não é possível auditar depois quanto foi abatido antecipadamente
  em cada operação; só o estado final é visível.

### ADR-004 — Restrito a dívidas ativas (atende: RF02)
- **Contexto:** dívidas inativas (`ativo = false`) podem ter parcelas futuras já
  materializadas (ADR-004 da spec 009).
- **Decisão:** quitação antecipada só é permitida para dívidas com `ativo = true`; a
  ação fica indisponível para dívidas inativas.
- **Motivo:** decisão explícita do usuário — simplifica o caso de uso e evita
  ambiguidade sobre reativar implicitamente uma dívida pausada ao tentar quitá-la.
- **Consequências:** o usuário precisa reativar a dívida (catch-up da spec 013) antes
  de poder quitá-la antecipadamente.

### ADR-005 — Prévia calculada no client, reaproveitando a fórmula do RPC (atende: RF07)
- **Contexto:** era preciso decidir onde calcular a prévia do novo plano — no client
  (TypeScript) ou via uma chamada prévia de "simulação" ao backend.
- **Decisão:** a prévia é calculada inteiramente no client, com a mesma fórmula
  aritmética simples aplicada pelo RPC (RF05/RF06), sem endpoint de simulação
  adicional.
- **Motivo:** a fórmula é trivial (poucas linhas); evita um endpoint extra só para
  prévia. Mesmo trade-off já aceito no ADR-A da spec 013 (lógica duplicada entre
  TypeScript e PL/pgSQL).
- **Consequências:** qualquer mudança futura na fórmula de recálculo precisa ser
  replicada em dois lugares (client e RPC) — mesmo risco já aceito na spec 013.

## Riscos e trade-offs

- Duplicação da fórmula de recálculo entre o client (prévia, ADR-005) e o RPC
  (aplicação real) → mitigação: fórmula simples e coberta pela verificação manual
  (Plano de implementação); revisão cuidadosa ao alterar qualquer uma das duas
  implementações, sinalizada na skill `projecao-financeira`.
- Pequena diferença de centavos entre a soma das parcelas recalculadas e o saldo
  restante exato (ADR-002) → mitigação: nenhuma automática, aceito pelo usuário.
- Sem histórico de quitações antecipadas (ADR-003) → usuário não pode auditar depois
  quanto/quando abateu antecipadamente → mitigação: nenhuma automática; revisitar em
  spec futura se necessário.

## Critérios de aceitação

- [ ] (RF01) QUANDO o usuário confirmar pagamento de uma transação de dívida ativa com
      quitação antecipada habilitada, o excedente sobre a parcela vigente DEVE abater o
      saldo restante da dívida.
- [ ] (RF02) SE a dívida estiver inativa, ENTÃO a quitação antecipada NÃO DEVE estar
      disponível em nenhum dos dois pontos de entrada.
- [ ] (RF03) SE o valor declarado for maior ou igual ao saldo restante total, ENTÃO a
      dívida DEVE ser quitada imediatamente, sem pedir estratégia, e as transações
      futuras não pagas DEVEM ser excluídas.
- [ ] (RF04) O sistema DEVE oferecer as duas estratégias de recálculo quando restar
      saldo.
- [ ] (RF05) A estratégia "manter valor da parcela" DEVE calcular a nova quantidade
      arredondando para cima e um novo valor uniforme consistente.
- [ ] (RF06) A estratégia "manter quantidade de parcelas" DEVE manter a quantidade e
      calcular um novo valor uniforme consistente.
- [ ] (RF07) O sistema DEVE exibir a prévia do novo plano antes da confirmação.
- [ ] (RF08) Após confirmar o recálculo, as transações futuras não pagas DEVEM refletir
      o novo valor uniforme, e as excedentes DEVEM ser excluídas.
- [ ] (RF09) `quantidade_parcelas` da dívida DEVE refletir o novo total após o
      recálculo.
- [ ] (RF10) O sistema DEVE permitir quitação antecipada pela tela de Dívidas, sem
      transação associada, para dívida ativa.
- [ ] (RF11) A quitação antecipada pela tela de Dívidas NÃO DEVE marcar nenhuma
      transação como paga.
- [ ] (RF12) SE o valor declarado for menor ou igual a zero, ENTÃO o sistema DEVE
      recusar a operação.
- [ ] (RF13) SE qualquer etapa da quitação antecipada falhar, ENTÃO nenhuma parte DEVE
      ser salva (nem a dívida, nem as transações, nem o pagamento associado).

## Plano de implementação

1. Escrever a função RPC `fn_quitar_antecipadamente_divida` no Supabase (SQL Editor),
   cobrindo quitação total (RF03) e as duas estratégias de recálculo (RF05/RF06), com
   ajuste atômico de `dividas` e `transactions` (RF08/RF09/RF13).
2. `lib/schemas/quitacao-antecipada.schema.ts` (zod) — valida `valor`, `estrategia`
   (obrigatória exceto quitação total) e `transacao_id` opcional.
3. `lib/actions/dividas.ts` — nova função `quitarAntecipadamente` chamando a RPC.
4. `app/api/dividas/[id]/quitacao-antecipada/route.ts` (`POST`).
5. `lib/queries/dividas.ts` — helper de cálculo da prévia (mesma fórmula do RF05/RF06),
   reaproveitado no client (ADR-005).
6. Estender `ConfirmarPagamentoDialog` (transações) com o checkbox, a escolha de
   estratégia e a prévia, chamando o novo endpoint com `transacao_id` quando
   habilitado.
7. Nova ação/diálogo na tela de Dívidas para quitação antecipada standalone (RF10/RF11),
   habilitada só para dívidas ativas (RF02).
8. Verificação manual (sem testes automatizados, PRD → Restrições): quitação parcial
   com as duas estratégias, quitação total, dívida inativa bloqueada, transações
   futuras ajustadas/excluídas corretamente, e reflexo correto no dashboard de dívidas
   (specs 009/021/022).

## Skills relacionadas

- `.agents/skills/database/` — nova função RPC, criação manual (SQL Editor), mesmo
  padrão da spec 013.
- `.agents/skills/projecao-financeira/` — recálculo de parcelas é lógica de risco alto
  de erro silencioso; revisar com atenção redobrada.
- `.agents/skills/arquitetura/` — Route Handler novo; RPC chamada de dentro dele, sem
  substituir o padrão de mutation existente.
- `.agents/skills/seguranca/` — validação zod no novo endpoint; RLS herdada, sem
  policy especial.
- `.agents/skills/convencoes/` — nomenclatura em português das novas estratégias/campos.
- `.agents/skills/tecnologias/forms/` — checkbox, seleção de estratégia e prévia no
  `ConfirmarPagamentoDialog` e no novo diálogo da tela de Dívidas.
- `.agents/skills/tecnologias/tanstack/` — hook novo de mutation para o endpoint de
  quitação antecipada.

## Checklist de autorrevisão da spec

- [x] Nenhum marcador `[NECESSITA CLARIFICAÇÃO]` pendente.
- [x] Todo RF é observável, testável e usa um padrão EARS.
- [x] Todo RF rastreia a uma história de usuário; todo critério rastreia a um RF.
- [x] "Fora do escopo" está preenchido.
- [x] RNF são mensuráveis (sem termos vagos).
- [x] Critérios de aceitação são verificáveis.
- [x] Toda ADR tem motivo e alternativas descartadas.
- [x] A spec não contém código de produção (descreve o quê/porquê, não o como).
- [x] Sem complexidade não justificada (histórico e parcela residual explicitamente
      fora do escopo, por decisão do usuário).
