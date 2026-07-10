# Spec 009 — Dívidas e Compras: cadastro de dívidas com quitação projetada e simulação de compra parcelada

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia.

| Campo | Valor |
|-------|-------|
| ID | 009 |
| Slug | `dividas-compras` |
| Status | Concluída |
| Criada em | 2026-07-09 |
| Atualizada em | 2026-07-09 |
| Responsável | Usuário (dono do produto) |

## Objetivo

O usuário PJ do Guardadinho (PRD → Objetivo) planeja o futuro financeiro, mas hoje não
tem onde registrar dívidas/financiamentos existentes nem como decidir a melhor forma de
adquirir uma compra grande (ex.: R$ 2.000 em periféricos) sem cartão de crédito. Esta
spec adiciona (1) um cadastro de dívidas com quitação projetada, e (2) uma área nova
"Compras" que simula se é melhor comprar tudo de uma vez num mês futuro ou fracionar a
compra em itens menores ao longo de vários meses, respeitando o fluxo de caixa
projetado.

## Contexto

Investigação de código confirmou que **nenhum conceito de dívida, empréstimo,
financiamento, parcelamento ou compra planejada existe hoje** no produto — nem tabela,
nem schema zod, nem ADR (as cinco tabelas atuais são `categories`, `recurring_rules`,
`income_sources`, `pj_tax_config`, `transactions`, ver PRD → Modelo de dados). É um
domínio 100% novo.

O usuário não possui cartão de crédito — "parcelar" uma compra, na prática, significa
fracionar a aquisição em itens menores comprados um de cada vez à vista, não um
financiamento com juros. Já uma dívida existente (ex.: um empréstimo já contraído) é
modelada com parcela fixa, sem cálculo de juros nesta versão (decisão explícita do
usuário — ver Rodada de clarificação).

Esta spec depende da Spec 010 (`010-dashboard-reserva-fluxo-comprometido.md`) para a
função de cálculo de "livre mensal" usada pela simulação de Compras — ver Dependências.

## Escopo

**Dentro do escopo**
- CRUD de `dividas`: nome, categoria, valor da parcela, quantidade total de parcelas,
  dia de vencimento, data de início, ativo/inativo (toggle, sem exclusão definitiva —
  mesmo padrão de `recurring_rules`/`income_sources`, ADR-009 do PRD).
- Materialização das parcelas futuras de uma dívida ativa como `transactions` de
  despesa, mesmo padrão de `recurring_rules`, respeitando o teto da quantidade total de
  parcelas.
- Confirmação de pagamento de parcela reaproveitando o fluxo já existente de "marcar
  como paga" de `transactions`.
- Cálculo derivado de parcelas restantes, valor restante e data de quitação projetada
  por dívida ativa.
- Seção "Dívidas — Quitação Projetada" no dashboard.
- Área nova **Compras**: formulário de simulação (valor total, categoria, nome,
  opcionalmente número de itens divisíveis) que calcula e recomenda entre comprar à
  vista num mês futuro ou fracionar a compra em itens menores ao longo de vários meses.

**Fora do escopo**
- Cálculo de juros/amortização de dívidas — a parcela é sempre um valor fixo informado
  pelo usuário, sem "custo real"/juros restante calculado.
- Crediário, financiamento de loja, boleto parcelado ou qualquer mecanismo de crédito
  real como forma de parcelar uma compra — "parcelar" aqui é sempre fracionar em
  compras à vista menores.
- Persistência de simulações de compra — a simulação é efêmera, existe só na resposta
  da requisição (mesmo espírito do cenário de projeção, ADR-017 do PRD).
- Histórico de simulações de compra passadas ou comparação entre simulações.
- Alteração da lógica de materialização mensal de `recurring_rules`/`income_sources`
  já existente (specs 003/005).

## Histórias de usuário

- **HU01** — Como usuário, quero cadastrar uma dívida existente (empréstimo,
  financiamento), para acompanhar quanto falta e quando será quitada.
- **HU02** — Como usuário, quero que as parcelas futuras de uma dívida apareçam na
  minha projeção financeira, para que meu fluxo de caixa e saldo projetado considerem
  esse compromisso.
- **HU03** — Como usuário, quero confirmar o pagamento de uma parcela de dívida, para
  manter o controle de quanto já foi quitado.
- **HU04** — Como usuário, quero ver no dashboard quanto falta, quantas parcelas
  restam e a data de quitação projetada de cada dívida ativa, para saber quando vou me
  livrar desse compromisso.
- **HU05** — Como usuário, quero simular se é melhor comprar algo à vista num mês
  futuro ou fracionado em compras menores, para decidir a forma mais rápida e segura
  de adquirir sem comprometer meu saldo, já que não tenho cartão de crédito.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário autenticado (único usuário da V1) | Cadastra dívidas, confirma parcelas pagas e simula planos de compra |

## Requisitos Funcionais (EARS)

- **RF01** (HU01) — O sistema DEVE permitir cadastrar uma dívida com nome, categoria,
  valor da parcela, quantidade total de parcelas, dia de vencimento e data de início.
  _(ubíquo)_
- **RF02** (HU01) — SE o cadastro de uma dívida omitir nome, categoria, valor da
  parcela, quantidade total de parcelas, dia de vencimento ou data de início, ENTÃO o
  sistema DEVE recusar o cadastro e indicar o campo faltante. _(indesejado)_
- **RF03** (HU02) — QUANDO o usuário solicitar a materialização da projeção, o sistema
  DEVE gerar, para cada dívida ativa e cada mês do intervalo solicitado, uma
  `transaction` de despesa vinculada à dívida, sem ultrapassar a quantidade total de
  parcelas da dívida e sem duplicar entradas já materializadas para o mesmo mês/dívida.
  _(evento)_
- **RF04** (HU02) — SE uma dívida já tiver o número total de parcelas materializado,
  ENTÃO o sistema NÃO DEVE gerar novas `transactions` para essa dívida em meses
  seguintes. _(indesejado)_
- **RF05** (HU03) — QUANDO o usuário confirmar o pagamento de uma `transaction`
  vinculada a uma dívida, o sistema DEVE considerar essa parcela paga, reaproveitando o
  mesmo fluxo de confirmação de pagamento já existente para transações. _(evento)_
- **RF06** (HU03) — O sistema DEVE considerar uma dívida quitada quando o número de
  parcelas confirmadas (`pago = true`) for igual à quantidade total de parcelas da
  dívida. _(ubíquo)_
- **RF07** (HU04) — O sistema DEVE exibir, para cada dívida ativa e ainda não quitada,
  o valor restante (parcelas restantes × valor da parcela), a quantidade de parcelas
  restantes e a data prevista de quitação. _(ubíquo)_
- **RF08** (HU04) — SE uma dívida estiver quitada (RF06), ENTÃO o sistema NÃO DEVE
  exibi-la na seção "Dívidas — Quitação Projetada" do dashboard. _(indesejado)_
- **RF09** (HU01) — O sistema DEVE permitir desativar uma dívida (campo `ativo`),
  interrompendo a geração de novas parcelas sem apagar parcelas já geradas ou
  confirmadas — mesmo padrão de `recurring_rules`/`income_sources` (ADR-009 do PRD).
  _(ubíquo)_
- **RF10** (HU05) — QUANDO o usuário solicitar uma simulação de compra informando
  nome, valor total e categoria (e, opcionalmente, número de itens divisíveis), o
  sistema DEVE calcular e retornar ao menos dois planos: comprar à vista no primeiro
  mês viável e comprar fracionada (um item por mês) ao longo de N meses. _(evento)_
- **RF11** (HU05) — SE um plano de compra (à vista ou fracionado) deixar o saldo livre
  acumulado projetado negativo em algum mês do plano, ENTÃO o sistema DEVE marcá-lo
  como inviável, sem sugeri-lo como recomendado. _(indesejado)_
- **RF12** (HU05) — O sistema DEVE recomendar, entre os planos viáveis (RF11), aquele
  que conclui a compra (adquire o valor total) no menor número de meses. _(ubíquo)_
- **RF13** (HU05) — SE nenhum plano for viável dentro do horizonte de simulação de 12
  meses, ENTÃO o sistema DEVE informar que não há plano viável no horizonte, sem erro.
  _(indesejado)_
- **RF14** (HU05) — A simulação de compra NÃO DEVE persistir nenhum registro — existe
  somente na resposta da requisição. _(ubíquo)_

## Requisitos Não-Funcionais

- **RNF01** — Todo cadastro/edição de dívida e toda simulação de compra DEVEM validar
  a entrada via zod, mesma camada única de validação do restante do projeto (PRD
  RNF02).
- **RNF02** — A tabela `dividas` e sua materialização DEVEM operar sob as mesmas
  policies de RLS por `user_id` já vigentes nas demais tabelas — nenhuma policy
  especial.
- **RNF03** — A simulação de compra DEVE calcular os planos reaproveitando os dados de
  "livre mensal" já calculados pela Spec 010, sem chamada a serviço externo e sem
  criar dado novo no banco.
- **RNF04** — O horizonte de simulação de compra é limitado a 12 meses a partir do mês
  atual.

## Design técnico

- Nova tabela `dividas`, seguindo o padrão `user_id` + RLS das demais tabelas
  (`.agents/skills/database/`).
- `transactions` ganha uma nova FK `divida_id` (nullable), no mesmo padrão de
  `recurring_rule_id`/`income_source_id`.
- `lib/schemas/divida.schema.ts` (zod) — schema compartilhado form ↔ Route Handler
  (PRD RNF02).
- `lib/actions/dividas.ts` + `app/api/dividas/route.ts` (`GET`/`POST`) e
  `app/api/dividas/[id]/route.ts` (`PATCH` — edição e toggle `ativo`, sem `DELETE`,
  mesmo padrão ADR-009 do PRD).
- `lib/actions/materializar-projecao.ts` (spec 005) estendido para também considerar
  dívidas ativas na materialização, com controle de teto pela quantidade total de
  parcelas (RF03/RF04) — mesma função, sem endpoint novo de materialização.
- `lib/queries/dividas.ts` — funções derivadas: parcelas confirmadas, parcelas
  restantes, valor restante, quitada (RF06/RF07/RF08), sem coluna própria de "parcelas
  pagas" (ver ADR-003).
- Componente novo `components/dashboard/dividas-quitacao-list.tsx`, inserido em
  `app/(dashboard)/page.tsx` junto às seções da Spec 010.
- Tela nova `app/(dashboard)/dividas/page.tsx` — lista + formulário de CRUD de
  dívidas, mesmo padrão visual das telas de Regras Recorrentes/Fontes de Renda (spec
  003); item novo na sidebar.
- `app/api/compras/simular/route.ts` (`POST`) — calcula os planos (RF10-RF13),
  reaproveitando a função de "livre mensal" de `lib/queries/projecao.ts` (criada na
  Spec 010).
- Tela nova `app/(dashboard)/compras/page.tsx` — formulário de simulação + exibição
  dos planos calculados; item novo na sidebar (a "nova área chamada Compras" pedida
  pelo usuário).

### Contratos (API / dados)

**Modelo de dados** — nova tabela `dividas`:

```sql
create table dividas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  categoria_id uuid not null references categories(id),
  nome text not null,
  valor_parcela numeric not null,
  quantidade_parcelas int not null,
  dia_vencimento int not null check (dia_vencimento between 1 and 31),
  data_inicio date not null,
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);

alter table transactions
  add column divida_id uuid null references dividas(id);
```

**`GET /api/dividas`** — lista dívidas do usuário com campos derivados:

```json
[
  {
    "id": "uuid",
    "nome": "Empréstimo pessoal",
    "categoria_id": "uuid",
    "valor_parcela": 350.00,
    "quantidade_parcelas": 12,
    "parcelas_pagas": 3,
    "parcelas_restantes": 9,
    "valor_restante": 3150.00,
    "data_quitacao_projetada": "2027-04",
    "ativo": true,
    "quitada": false
  }
]
```

**`POST /api/dividas`** — `{ nome, categoria_id, valor_parcela, quantidade_parcelas, dia_vencimento, data_inicio }`

**`PATCH /api/dividas/[id]`** — mesmos campos de `POST` + `{ ativo }`, todos opcionais.

**`POST /api/compras/simular`**:

```json
// Request
{ "nome": "Periféricos", "valor_total": 2000.00, "categoria_id": "uuid", "num_itens": 4 }

// Response
{
  "planos": [
    { "tipo": "a_vista", "mes_conclusao": "2026-09", "viavel": true, "recomendado": false },
    {
      "tipo": "fracionado",
      "num_parcelas": 4,
      "valor_por_parcela": 500.00,
      "mes_conclusao": "2026-10",
      "viavel": true,
      "recomendado": true
    }
  ]
}
```

Quando `num_itens` não é informado, o sistema testa planos fracionados de 2 a 6
parcelas além do plano à vista. Quando nenhum plano é viável (RF13), `"planos": []` e
um campo `"aviso": "nenhum plano viável no horizonte de 12 meses"`.

### Integrações externas

Nenhuma — mesma superfície das specs 005-008 (Supabase Postgres + Auth + RLS).

## Dependências

- Spec 010 (`010-dashboard-reserva-fluxo-comprometido.md`) — fornece a função de
  cálculo de "livre mensal" (comprometido/livre) consumida pela simulação de Compras
  (RF10-RF13). Ordem de implementação recomendada: (1) modelo de dados de dívidas
  desta spec, (2) seções 1-3 do dashboard da Spec 010, (3) simulação de Compras desta
  spec.
- Spec 005 (`005-transacoes-projecao-dashboard.md`) — `materializar-projecao.ts` e
  fluxo de "marcar como paga" reaproveitados por RF03/RF05.
- `.agents/skills/database/` — padrão de `ALTER TABLE`/`CREATE TABLE` manual já usado
  nas specs 003-005.
- `.agents/skills/projecao-financeira/` — regras de materialização e agregação.

## Decisões técnicas (ADRs)

### ADR-001 — Dívida sem cálculo de juros (atende: RF01)
- **Contexto:** dívidas reais (empréstimos, financiamentos) costumam ter juros, e o
  usuário pediu inicialmente "total de juros restante" como indicador no dashboard.
- **Decisão:** a dívida é modelada só com valor de parcela fixo e quantidade total de
  parcelas, sem campo de juros nem cálculo de "custo real"/juros restante nesta
  versão.
- **Motivo:** decisão explícita do usuário na rodada de clarificação — evita
  complexidade de amortização sem um caso de uso imediato bem definido.
- **Consequências:** o indicador "juros restante" mencionado na ideia original do
  usuário não é implementado nesta spec; se necessário no futuro, exige nova spec/ADR
  revisitando esta decisão.

### ADR-002 — Dívida materializa `transactions` via `divida_id`, mesmo padrão de `recurring_rules` (atende: RF03, RF04, RF05)
- **Contexto:** era preciso decidir se as parcelas futuras de uma dívida viram
  `transactions` (como `recurring_rules` já faz) ou se ficam numa consulta separada,
  sem tocar na tabela `transactions`.
- **Decisão:** dívida é uma origem de materialização igual a `recurring_rules`; cada
  parcela futura é uma `transaction` pré-gerada, e a confirmação de pagamento
  reaproveita o mesmo fluxo já existente (`marcarComoPaga`).
- **Motivo:** reaproveita 100% da infraestrutura já validada de materialização e
  confirmação de pagamento, em vez de criar um mecanismo de acompanhamento paralelo
  só para dívidas.
- **Consequências:** `materializar-projecao.ts` cresce em responsabilidade (mais uma
  origem além de `recurring_rules`/`income_sources`); a materialização de dívida
  precisa parar ao atingir a quantidade total de parcelas, diferente de
  `recurring_rules` que só para em `data_fim` opcional.

### ADR-003 — Quitação derivada por contagem de `transactions` confirmadas, sem coluna "parcelas pagas" (atende: RF06, RF07, RF08)
- **Contexto:** era preciso guardar quantas parcelas de uma dívida já foram pagas.
- **Decisão:** "parcelas pagas" é sempre contado a partir de `transactions` com
  `divida_id` correspondente e `pago = true`, nunca uma coluna própria persistida em
  `dividas`.
- **Motivo:** evita duas fontes de verdade sobre o mesmo dado — mesmo princípio já
  aplicado no PRD (ADR-004: composição de despesas via FK existente, não coluna
  duplicada).
- **Consequências:** calcular "parcelas restantes"/"quitada" exige uma consulta
  agregada sobre `transactions` a cada leitura, aceitável no volume baixo do projeto
  (PRD RNF01).

### ADR-004 — Toggle "ativo" em vez de exclusão para dívidas (atende: RF09)
- **Contexto:** dívidas são referenciadas por FK em `transactions` (via `divida_id`),
  mesma situação de `recurring_rules`/`income_sources`.
- **Decisão:** o único controle de "remover" uma dívida é o campo `ativo`; sem
  exclusão definitiva.
- **Motivo:** mesmo motivo do ADR-009 do PRD — evita perder o vínculo de
  `transactions` já geradas/confirmadas quando o usuário só quer parar de gerar novas
  parcelas.
- **Consequências:** desativar uma dívida não quita nem apaga parcelas já geradas;
  só impede novas parcelas futuras.

### ADR-005 — Simulação de Compras efêmera, sem persistência (atende: RF14)
- **Contexto:** era preciso decidir se cada simulação de compra vira um registro
  consultável depois.
- **Decisão:** a simulação não é salva — existe só na resposta da requisição, mesmo
  padrão do "cenário" de projeção (ADR-017 do PRD).
- **Motivo:** decisão explícita do usuário — evita criar uma tabela nova e uma camada
  de CRUD para um recurso sem caso de uso claro de "consultar depois" ainda.
- **Consequências:** comparar simulações de datas diferentes no futuro exigiria
  revisitar esta decisão numa spec nova.

### ADR-006 — Critério de recomendação: menor tempo sem saldo livre negativo (atende: RF11, RF12)
- **Contexto:** era preciso um critério objetivo para escolher entre planos à vista e
  fracionados.
- **Decisão:** um plano só é elegível a recomendado se não deixar o saldo livre
  acumulado negativo em nenhum mês do plano (RF11); entre os elegíveis, vence o de
  menor número de meses até concluir a compra (RF12).
- **Motivo:** decisão explícita do usuário — prioriza segurança financeira (nunca
  ficar no vermelho) e, dentro disso, a aquisição mais rápida possível.
- **Consequências:** planos que economizariam mais no total (ex.: esperar mais e
  comprar tudo com desconto à vista) não são considerados — fora de escopo, o produto
  não modela desconto por pagamento à vista.

### ADR-007 — "Parcelamento" sem cartão de crédito = compra fracionada por item, não dívida com juros (atende: RF10)
- **Contexto:** o usuário não tem cartão de crédito; "parcelar uma compra" no produto
  não pode assumir um mecanismo de crédito real (financiamento, crediário).
- **Decisão:** "fracionar" uma compra significa comprar um item/fração menor por vez,
  pago integralmente à vista a cada mês, na medida em que o saldo livre permite —
  nunca uma dívida com parcelas fixas e juros.
- **Motivo:** decisão explícita do usuário, reflete a realidade de quem não usa
  cartão de crédito.
- **Consequências:** a simulação de Compras não cria nenhuma `dívida` nova
  automaticamente (ADR-005) — se o usuário quiser registrar o compromisso formalmente,
  cadastra uma dívida manualmente pela tela de CRUD desta spec.

## Riscos e trade-offs

- **Risco:** sem cálculo de juros (ADR-001), dívidas com juros reais mostrarão só o
  valor nominal restante, não o "custo real" da dívida. → Mitigação: nenhuma
  automática, aceito pelo usuário; revisitar em spec futura se necessário.
- **Risco:** sem persistência da simulação de Compras (ADR-005), o usuário não pode
  comparar recomendações de datas diferentes depois. → Mitigação: nenhuma automática,
  mesma decisão já aceita para o cenário de projeção (PRD ADR-017).
- **Risco:** se o horizonte de projeção materializado for menor que 12 meses no
  momento da simulação, um plano viável mais distante pode não ser encontrado. →
  Mitigação: RF13 informa "sem plano viável no horizonte" sem erro; o usuário pode
  rodar a projeção manualmente para mais meses e simular de novo.
- **Risco:** implementar esta spec antes da Spec 010 deixa a simulação de Compras sem
  a função de "livre mensal" de que depende. → Mitigação: seguir a ordem de
  implementação recomendada na seção Dependências.

## Critérios de aceitação

- [ ] (RF01) O sistema DEVE permitir cadastrar uma dívida com nome, categoria, valor
  da parcela, quantidade total de parcelas, dia de vencimento e data de início.
- [ ] (RF02) SE um campo obrigatório do cadastro de dívida faltar, ENTÃO o sistema
  DEVE recusar o cadastro indicando o campo faltante.
- [ ] (RF03) QUANDO a projeção for materializada, o sistema DEVE gerar as
  `transactions` de parcelas futuras de cada dívida ativa, sem duplicar e sem
  ultrapassar a quantidade total de parcelas.
- [ ] (RF04) SE uma dívida já tiver todas as parcelas materializadas, ENTÃO nenhuma
  nova `transaction` DEVE ser gerada para ela.
- [ ] (RF05) QUANDO o usuário confirmar o pagamento de uma parcela de dívida, o
  sistema DEVE registrar a confirmação pelo mesmo fluxo já existente.
- [ ] (RF06) O sistema DEVE considerar quitada uma dívida com todas as parcelas
  confirmadas.
- [ ] (RF07) O sistema DEVE exibir valor restante, parcelas restantes e data de
  quitação projetada de cada dívida ativa não quitada.
- [ ] (RF08) SE uma dívida estiver quitada, ENTÃO ela NÃO DEVE aparecer na lista de
  "Quitação Projetada".
- [ ] (RF09) O sistema DEVE permitir desativar uma dívida sem apagar parcelas já
  geradas/confirmadas.
- [ ] (RF10) QUANDO o usuário simular uma compra, o sistema DEVE retornar ao menos um
  plano à vista e um plano fracionado.
- [ ] (RF11) SE um plano deixar o saldo livre negativo em algum mês, ENTÃO ele DEVE
  ser marcado como inviável e nunca recomendado.
- [ ] (RF12) O sistema DEVE recomendar o plano viável de menor duração.
- [ ] (RF13) SE nenhum plano for viável no horizonte de 12 meses, ENTÃO o sistema
  DEVE informar isso sem erro.
- [ ] (RF14) A simulação de compra NÃO DEVE persistir nenhum dado.

## Plano de implementação

1. Criar a tabela `dividas` e a coluna `transactions.divida_id` no Supabase (manual,
   mesmo padrão das specs 003-005).
2. `lib/schemas/divida.schema.ts` (zod).
3. `lib/actions/dividas.ts` + `app/api/dividas/route.ts` + `app/api/dividas/[id]/route.ts`
   (CRUD + toggle `ativo`).
4. Estender `lib/actions/materializar-projecao.ts` para incluir dívidas ativas na
   materialização (RF03/RF04, ADR-002).
5. `lib/queries/dividas.ts` — parcelas restantes, valor restante, data de quitação,
   quitada (RF06/RF07/RF08, ADR-003).
6. Componente `components/dashboard/dividas-quitacao-list.tsx` + inserir em
   `app/(dashboard)/page.tsx`.
7. Tela `app/(dashboard)/dividas/page.tsx` (CRUD) + item na sidebar.
8. `app/api/compras/simular/route.ts` (`POST`), reaproveitando a função de "livre
   mensal" da Spec 010 (RF10-RF14).
9. Tela `app/(dashboard)/compras/page.tsx` (formulário + planos) + item na sidebar.
10. Verificação manual (sem testes automatizados, PRD → Restrições): materialização de
    dívida não duplica parcelas e para no teto; dívida quitada some da lista ativa;
    simulação de compra não persiste nada; planos inviáveis nunca aparecem como
    recomendados; desativar dívida não apaga histórico.

## Skills relacionadas

- `.agents/skills/database/` — nova tabela `dividas`, RLS por `user_id`, `ALTER TABLE`
  manual em `transactions`.
- `.agents/skills/projecao-financeira/` — extensão de `materializar-projecao.ts` e da
  lógica de "livre mensal" consumida pela simulação de Compras.
- `.agents/skills/arquitetura/` — novos Route Handlers, novas telas seguindo o padrão
  de camadas existente.
- `.agents/skills/seguranca/` — validação zod em todos os endpoints novos; RLS
  herdada.
- `.agents/skills/convencoes/` — nomenclatura em português/snake_case das novas
  entidades.
- `.agents/skills/tecnologias/forms/` — formulários de dívida e de simulação de
  compra (react-hook-form + zod).
- `.agents/skills/tecnologias/tanstack/` — hooks de TanStack Query para os novos
  endpoints.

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
