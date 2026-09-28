# Spec 030 — Estratégia de pagamento de dívidas com aporte extra

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia.

| Campo | Valor |
|-------|-------|
| ID | 030 |
| Slug | `estrategia-pagamento-dividas` |
| Status | Concluída |
| Criada em | 2026-09-28 |
| Atualizada em | 2026-09-28 |
| Responsável | Usuário (dono do produto) |

## Objetivo

Mostrar ao usuário, dado um valor extra que ele consegue pagar por mês, em que ordem
atacar as dívidas ativas e quando cada uma seria quitada em três estratégias — para
escolher a abordagem com base em números, não em intuição.

## Contexto

Dívidas no Guardadinho não têm juros (ADR-035 do PRD): a estratégia "avalanche"
(maior juro primeiro) não se aplica. O que muda entre abordagens é **quando** cada
dívida acaba e **quanto caixa mensal** é liberado ao longo do caminho. A quitação
antecipada real já existe (spec 023); esta tela só compara cenários, sem gravar nada.

## Escopo

**Dentro do escopo**
- Tela `/dividas/estrategia`, acessível por botão na tela de Dívidas.
- Campo "aporte extra por mês" (R$).
- Comparação de três estratégias: menor saldo restante primeiro (bola de neve),
  maior parcela primeiro, menos parcelas restantes primeiro.
- Por estratégia: ordem de ataque, mês de quitação de cada dívida vs. sem aporte,
  mês em que tudo estará quitado, e caixa mensal liberado acumulado.
- Indicação da estratégia recomendada.

**Fora do escopo**
- Juros nas dívidas.
- Persistir o aporte ou o resultado.
- Executar a quitação (continua pela spec 023).

## Histórias de usuário

- **HU01** — Como usuário, quero informar quanto consigo pagar a mais por mês e ver em
  que ordem quitar minhas dívidas, para escolher a melhor abordagem.
- **HU02** — Como usuário, quero comparar as abordagens lado a lado, para entender o
  trade-off entre "primeira vitória rápida" e "liberar caixa cedo".

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário autenticado | Informa o aporte e lê a comparação |

## Requisitos Funcionais (EARS)

- **RF01** (HU01) — O sistema DEVE considerar apenas dívidas ativas e não quitadas.
  _(ubíquo)_
- **RF02** (HU01) — QUANDO o usuário informar o aporte extra, o sistema DEVE simular,
  mês a mês, o pagamento das parcelas mínimas de todas as dívidas mais o aporte
  direcionado à dívida-alvo da estratégia; ao quitar uma dívida, sua parcela DEVE
  somar-se ao aporte nos meses seguintes. _(evento)_
- **RF03** (HU02) — O sistema DEVE apresentar, para cada estratégia, a ordem de ataque
  e o mês de quitação de cada dívida, comparado ao mês sem aporte. _(ubíquo)_
- **RF04** (HU02) — O sistema DEVE recomendar a estratégia com maior caixa liberado
  acumulado no horizonte; em empate, a bola de neve. _(ubíquo)_
- **RF05** (HU01) — SE não houver dívida ativa e não quitada, ENTÃO o sistema DEVE
  exibir mensagem informando que não há o que planejar. _(indesejado)_
- **RF06** (HU01) — ENQUANTO o aporte for zero, o sistema DEVE exibir as três
  estratégias com os mesmos meses da projeção sem aporte. _(estado)_

## Requisitos Não-Funcionais

- **RNF01** — Cálculo 100% no client, sem chamada de rede além de `GET /api/dividas`.
- **RNF02** — Nenhuma escrita no banco.

## Design técnico

Função pura de simulação em `lib/` recebendo as dívidas com status
(`parcelas_restantes`, `valor_parcela`) e o aporte; a página `/dividas/estrategia`
consome `useDividas`, filtra ativas não quitadas e renderiza uma tabela por
estratégia. Sem endpoint, sem schema novo.

### Contratos (API / dados)

Nenhum endpoint novo. Entrada: `DividaComStatus[]` + `aporte_extra: number`.
Saída por estratégia: `{ chave, nome, ordem: [{ divida_id, nome, mes_quitacao,
mes_quitacao_sem_aporte }], mes_final, caixa_liberado_acumulado }`.

### Integrações externas

Nenhuma.

## Dependências

- Spec 009/023 (`/api/dividas` com `parcelas_restantes`, `quitada`).

## Decisões técnicas (ADRs)

### ADR-001 — Simulação no client, reaproveitando `/api/dividas` (atende: RF02, RNF01)
- **Contexto:** poderia ser um `POST` de cálculo como `/api/simulador/projecao`.
- **Decisão:** função pura no client, mesmo precedente da prévia de quitação
  antecipada (ADR-084 do PRD).
- **Motivo:** todos os dados necessários já chegam em `GET /api/dividas`; um endpoint
  só adicionaria latência e código.
- **Consequências:** se a simulação precisar de dados fora do payload de dívidas,
  migrar para endpoint.

### ADR-002 — Três estratégias fixas, sem juros (atende: RF03, RF04)
- **Contexto:** sem juros, o total pago é igual em qualquer ordem.
- **Decisão:** comparar bola de neve, maior parcela e menos parcelas restantes;
  recomendar pelo caixa liberado acumulado.
- **Motivo:** decisão do usuário; são os critérios que fazem diferença sem juros.
  Alternativa descartada: adicionar coluna de juros (mudança de schema e cadastro).
- **Consequências:** métrica de recomendação é uma heurística — a tela mostra os
  dados brutos para o usuário decidir diferente.

### ADR-003 — Parcela liberada rola para o aporte (atende: RF02)
- **Contexto:** ao quitar uma dívida, a parcela pode "sobrar" ou ser redirecionada.
- **Decisão:** sempre redirecionada (efeito bola de neve em todas as estratégias).
- **Motivo:** é o comportamento que os métodos clássicos assumem; sem isso as
  estratégias não diferem.
- **Consequências:** a projeção sem aporte (baseline) não rola parcelas.

## Riscos e trade-offs

- Valor de parcela pode ter sido recalculado por quitação antecipada anterior →
  usa-se sempre `valor_parcela`/`parcelas_restantes` atuais do endpoint.

## Critérios de aceitação

- [x] (RF01) Dívidas inativas ou quitadas NÃO DEVEM aparecer na simulação.
- [x] (RF02/RF03) Com aporte > 0, cada estratégia DEVE mostrar mês de quitação por dívida menor ou igual ao sem aporte.
- [x] (RF04) Uma estratégia DEVE estar marcada como recomendada.
- [x] (RF05) Sem dívidas elegíveis, DEVE aparecer a mensagem.
- [x] (RF06) Com aporte 0, os meses DEVEM coincidir com a projeção sem aporte.

## Plano de implementação

1. Função pura de simulação com auto-checagem.
2. Página `/dividas/estrategia` + botão em `/dividas`.

## Skills relacionadas

- `.agents/skills/arquitetura/` — página sem endpoint.
- `.agents/skills/projecao-financeira/` — cuidado com lógica de "quando quita".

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
