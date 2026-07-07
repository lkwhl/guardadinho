# Spec 007 — Dashboard maduro: carga tributária, composição, poupança, concentração e confiabilidade da projeção

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia.

| Campo | Valor |
|-------|-------|
| ID | 007 |
| Slug | `dashboard-maduro-projecao` |
| Status | Concluída |
| Criada em | 2026-07-06 |
| Atualizada em | 2026-07-06 |
| Responsável | Usuário (dono do produto) |

## Objetivo

As specs 005 e 006 entregaram o dashboard inicial (saldo por mês, receita×despesa,
variação de gastos por categoria e análise por IA). Esta spec adiciona um segundo nível
de leitura sobre os mesmos dados já materializados — carga tributária efetiva,
composição de despesas, taxa de poupança, concentração de renda, confiabilidade da
própria projeção e um retrospecto anual — para que o usuário PJ enxergue não só
"quanto vai sobrar", mas também *quão saudável* e *quão confiável* é essa projeção,
sem precisar interpretar números soltos.

## Contexto

O usuário confirmou que o dashboard deve continuar centrado em projeção de gastos
(PRD → Objetivo, ADR-001) — esta spec não substitui nenhum gráfico existente, apenas
adiciona indicadores complementares sobre a mesma base de `transactions` já
materializada pela spec 005.

Ao investigar o schema para viabilizar a métrica de "divergência entre valor estimado
e valor real" (uma das seis métricas pedidas pelo usuário), foi identificada uma
limitação técnica real: `transactions` não guarda o valor estimado original de uma
regra/fonte variável — ao confirmar o pagamento, `ADR-004` da spec 005 sobrescreve o
único campo `valor` existente. Sem uma coluna nova, essa métrica é impossível de
calcular. O usuário optou por adicionar a coluna (ver ADR-001 desta spec) em vez de
descartar a métrica.

## Escopo

**Dentro do escopo**
- Carga tributária efetiva por mês (INSS + Simples ÷ receita bruta), ao longo do
  horizonte do dashboard.
- Composição de despesas por mês: total de despesas fixas vs. variáveis, e
  distribuição percentual por categoria sobre o total de despesas do mês (diferente
  da "variação vs. média móvel" já existente — aqui é proporção, não tendência).
- Taxa de poupança por mês (saldo ÷ receita líquida), ao longo do horizonte.
- Concentração de renda por mês (% da receita bruta vinda da fonte/cenário de maior
  valor daquele mês), ao longo do horizonte.
- Percentual de transações confirmadas (`pago = true`) vs. total de transações
  geradas, por mês do horizonte — indicador de confiabilidade da própria projeção.
- Divergência percentual média entre valor confirmado e valor originalmente
  estimado, por `recurring_rule`/`income_source` de tipo variável.
- Acumulado do ano corrente (YTD): receita líquida, despesa e saldo somados desde
  janeiro, considerando só transações reais confirmadas.
- Nova coluna `transactions.valor_projetado` (nullable), preenchida na geração de
  transações de regra/fonte variável, nunca sobrescrita depois.

**Fora do escopo**
- Bloco de "próximos vencimentos" (dia_vencimento/dia_recebimento) — decisão
  explícita do usuário nesta rodada; não é objetivo deste dashboard.
- Qualquer alteração na lógica de materialização de projeção, no cálculo de saldo/
  variação por categoria ou nos gráficos já entregues pelas specs 005/006 — esta spec
  só adiciona leituras novas sobre os mesmos dados.
- Migração retroativa de `valor_projetado` para transações já materializadas antes
  desta spec — não há como reconstruir um valor estimado que já foi sobrescrito.
- Metas/orçamento por categoria (ex: "limite de R$ 300 em Luz") — não foi pedido
  pelo usuário; tratar como possível spec futura se surgir a necessidade.
- Comparação de divergência entre cenários hipotéticos — a métrica de divergência
  olha só para transações reais confirmadas, não para cenários (ADR-001 da spec 005).

## Histórias de usuário

- **HU01** — Como usuário PJ, quero ver quanto da minha receita bruta vira imposto
  a cada mês, para entender minha carga tributária efetiva sem calcular manualmente.
- **HU02** — Como usuário, quero ver a composição das minhas despesas (fixas vs.
  variáveis, e por categoria), para entender onde meu dinheiro está concentrado, não
  só se ele variou.
- **HU03** — Como usuário, quero ver minha taxa de poupança mês a mês, para saber se
  estou guardando uma proporção saudável da minha renda, não só o valor absoluto.
- **HU04** — Como usuário, quero ver o quanto minha receita depende de uma única
  fonte, para enxergar o risco de concentração antes que ele vire um problema.
- **HU05** — Como usuário, quero saber quanto da projeção de um mês já é real
  (confirmado) e quanto ainda é estimativa, para calibrar minha confiança nos números
  exibidos.
- **HU06** — Como usuário, quero saber o quanto minhas estimativas de contas/receitas
  variáveis costumam divergir do valor real, para confiar mais (ou menos) na
  projeção dessas regras específicas.
- **HU07** — Como usuário, quero ver o acumulado do ano corrente, para ter uma visão
  retrospectiva sem precisar somar os meses manualmente.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário autenticado (único usuário da V1) | Consulta os indicadores novos do dashboard |

## Requisitos Funcionais (EARS)

- **RF01** (HU01) — O sistema DEVE exibir, para cada mês do horizonte do dashboard, o
  percentual da receita bruta convertido em INSS + Simples Nacional (carga tributária
  efetiva). _(ubíquo)_
- **RF02** (HU01) — SE um mês do horizonte não tiver nenhuma transação de receita,
  ENTÃO o sistema DEVE exibir a carga tributária daquele mês como indisponível, sem
  calcular divisão por zero. _(indesejado)_
- **RF03** (HU02) — O sistema DEVE exibir, para cada mês do horizonte, o total de
  despesas originadas de regras de tipo fixo e o total de despesas originadas de
  regras de tipo variável. _(ubíquo)_
- **RF04** (HU02) — O sistema DEVE exibir, para cada mês do horizonte, a distribuição
  percentual das despesas por categoria sobre o total de despesas daquele mês.
  _(ubíquo)_
- **RF05** (HU03) — O sistema DEVE exibir, para cada mês do horizonte, a taxa de
  poupança daquele mês (saldo dividido pela receita líquida). _(ubíquo)_
- **RF06** (HU03) — SE a receita líquida de um mês for zero, ENTÃO o sistema DEVE
  exibir a taxa de poupança daquele mês como indisponível, sem calcular divisão por
  zero. _(indesejado)_
- **RF07** (HU04) — O sistema DEVE exibir, para cada mês do horizonte, o percentual
  da receita bruta do mês proveniente da fonte de renda (ou cenário) de maior valor
  naquele mês. _(ubíquo)_
- **RF08** (HU05) — O sistema DEVE exibir, para cada mês do horizonte, o percentual
  de transações daquele mês já marcadas como pagas sobre o total de transações
  geradas para o mês. _(ubíquo)_
- **RF09** (HU06) — QUANDO uma transação for gerada a partir de uma `recurring_rule`
  ou `income_source` de `tipo_valor = variavel`, o sistema DEVE registrar o valor
  estimado original em `valor_projetado`, sem que operações subsequentes de
  confirmação de pagamento sobrescrevam esse valor. _(evento)_
- **RF10** (HU06) — O sistema DEVE exibir, por `recurring_rule`/`income_source` de
  tipo variável, a divergência percentual média entre o valor confirmado
  (`pago = true`) e o `valor_projetado` das transações já confirmadas dessa
  regra/fonte. _(ubíquo)_
- **RF11** (HU06) — SE uma regra ou fonte variável não tiver nenhuma transação
  confirmada com `valor_projetado` registrado, ENTÃO o sistema DEVE omiti-la da lista
  de divergência, sem erro. _(indesejado)_
- **RF12** (HU07) — O sistema DEVE exibir o total acumulado do ano corrente (receita
  líquida, despesa e saldo) somando apenas transações reais confirmadas
  (`pago = true`) desde janeiro daquele ano. _(ubíquo)_

## Requisitos Não-Funcionais

- **RNF01** — Todas as métricas novas (RF01–RF08, RF10, RF12) DEVEM ser calculadas
  por agregação read-only sobre `transactions` já materializadas — nenhuma nova
  lógica de materialização, trigger ou view (mantém ADR-001 do PRD).
- **RNF02** — Todo cálculo de percentual que envolva divisão (carga tributária,
  poupança, concentração, confirmação, divergência) DEVE tratar o caso de
  denominador zero retornando um valor explícito de indisponibilidade (`null`),
  nunca lançando exceção não tratada nem exibindo `NaN`/`Infinity`.
- **RNF03** — `valor_projetado`, quando preenchido, NUNCA DEVE ser alterado por
  nenhuma operação de escrita subsequente (ex.: marcar transação como paga) — só é
  gravado no momento da geração da transação.
- **RNF04** — As consultas novas DEVEM operar sob as mesmas policies de RLS por
  `user_id` já vigentes em `transactions` — nenhuma policy nova é criada nesta spec.

## Design técnico

Estende `lib/queries/projecao.ts` (`buscarResumoMensal`, spec 005) sem quebrar seu
contrato atual — os campos já consumidos por `SaldoDestaqueCard`,
`SaldoProjetadoChart`, `ReceitaDespesaChart` e `VariacaoCategoriaList` continuam
existindo; os campos novos são adições.

- `lib/schemas/transacao.schema.ts` — `TransacaoSchema` ganha `valor_projetado:
  z.number().nullable()`.
- `lib/actions/materializar-projecao.ts` — ao gerar uma transação a partir de regra
  ou fonte de `tipo_valor = variavel` (RF04 da spec 005), popula `valor_projetado`
  com o mesmo valor estimado usado em `valor`. Para regra/fonte de tipo fixo,
  `valor_projetado` permanece `null` (não há estimativa — o valor fixo já é exato,
  ver ADR-002 desta spec).
- `lib/actions/transacoes.ts` (`marcarComoPaga`) — segue alterando apenas `valor` e
  `pago`; `valor_projetado` nunca é tocado (RF09, RNF03).
- `lib/queries/projecao.ts` — `SaldoMensal` ganha os campos novos por mês,
  calculados a partir do mesmo array de linhas já buscado no horizonte (sem SELECTs
  adicionais, ver ADR-003). Duas novas funções/consultas: uma para `divergencias`
  (agrupando transações confirmadas com `valor_projetado` não nulo por
  `recurring_rule_id`/`income_source_id`) e uma para `acumulado_ano` (transações
  `pago = true` do ano corrente, fora do horizonte de meses do dashboard).
- `hooks/use-projecao.ts` — tipo `ResumoMensal` consumido pelo TanStack Query
  reflete os campos novos.
- Componentes novos em `components/dashboard/` (padrão SVG/CSS próprio, sem lib
  externa — ADR-006 da spec 005 / ADR-022 do PRD): indicadores de carga tributária,
  composição de despesas, taxa de poupança, concentração de renda e confiabilidade
  da projeção; uma lista de divergência por regra/fonte; um card de acumulado do
  ano. A quantidade exata de componentes (agrupados ou separados) fica a critério da
  implementação, desde que cada RF seja visualmente representado.

### Contratos (API / dados)

**`GET /api/projecao?meses=6`** (mesmo endpoint da spec 005, resposta estendida):

```json
{
  "saldo_por_mes": [
    {
      "mes_referencia": "2026-08",
      "receita": 7200.00,
      "despesa": 3100.00,
      "saldo": 4100.00,
      "carga_tributaria_percentual": 0.18,
      "despesas_fixas": 2000.00,
      "despesas_variaveis": 1100.00,
      "despesas_por_categoria": [
        { "categoria_id": "uuid", "categoria_nome": "Luz", "valor": 300.00, "percentual": 0.097 }
      ],
      "taxa_poupanca_percentual": 0.57,
      "concentracao_renda_percentual": 1.0,
      "percentual_confirmado": 0.0
    }
  ],
  "variacao_por_categoria": [
    { "categoria_id": "uuid", "categoria_nome": "Luz", "valor_atual": 300.00, "media_movel": 268.00, "variacao_percentual": 0.12 }
  ],
  "divergencias": [
    { "origem_id": "uuid", "origem_tipo": "recurring_rule", "nome": "Luz", "divergencia_percentual_media": 0.08 }
  ],
  "acumulado_ano": { "ano": "2026", "receita": 32000.00, "despesa": 14000.00, "saldo": 18000.00 }
}
```

Campos indisponíveis por divisão por zero (RF02, RF06) são `null`, nunca omitidos —
o client decide como exibir "sem dado" (RNF02).

**Modelo de dados** — uma única alteração em `transactions`:

```sql
alter table transactions
  add column valor_projetado numeric null;
```

Sem tabela nova; nenhuma outra coluna em `categories`, `recurring_rules`,
`income_sources` ou `pj_tax_config`.

### Integrações externas

Nenhuma — mesma superfície das specs 005/006 (Supabase Postgres + Auth + RLS).

## Dependências

- Spec 005 (`005-transacoes-projecao-dashboard.md`, Concluída) —
  `buscarResumoMensal`, `materializar-projecao.ts`, `marcarComoPaga` e os
  componentes de gráfico próprios são a base direta desta spec.
- Spec 006 (`006-dashboard-analise-ia.md`, Concluída) — layout atual do dashboard
  (card de destaque, gráficos, análise IA) onde os novos blocos são inseridos.
- `.agents/skills/projecao-financeira/` — regras de cálculo e agregação sobre
  `transactions`.
- `.agents/skills/database/` — padrão de `ALTER TABLE` manual já usado nas specs
  003–005 para esta nova coluna.

## Decisões técnicas (ADRs)

### ADR-001 — Nova coluna `valor_projetado`, sem tabela de histórico separada (atende: RF09, RF10)
- **Contexto:** era preciso guardar o valor estimado original de uma transação
  gerada por regra/fonte variável antes que a confirmação de pagamento o
  sobrescrevesse (ADR-004 da spec 005), para viabilizar a métrica de divergência
  pedida pelo usuário.
- **Decisão:** `transactions` ganha `valor_projetado` (nullable), preenchida só na
  geração de transações de regra/fonte de tipo variável, nunca sobrescrita por
  nenhuma operação posterior.
- **Motivo:** mantém relação 1:1 com a transação já existente, sem exigir uma
  tabela de auditoria genérica (fora do escopo desta spec — auditoria é
  responsabilidade separada, RF09 do PRD) só para guardar um valor.
- **Consequências:** transações materializadas antes desta spec não têm
  `valor_projetado` (ficam `null` para sempre) — a métrica de divergência (RF10)
  só passa a ter dado a partir de transações geradas após esta implementação; RF11
  cobre esse caso omitindo-as sem erro.

### ADR-002 — `valor_projetado` fica `null` para regras/fontes de tipo fixo (atende: RF09)
- **Contexto:** era preciso decidir se `valor_projetado` é preenchido também para
  transações de regra/fonte fixa, onde não há estimativa (o valor é sempre exato).
- **Decisão:** só transações originadas de `tipo_valor = variavel` recebem
  `valor_projetado`; para `tipo_valor = fixo`, o campo permanece `null`.
- **Motivo:** preencher `valor_projetado = valor_fixo` seria redundante — a
  divergência de um valor fixo é sempre zero por definição, e a métrica (RF10)
  existe justamente para medir a qualidade da estimativa de regras/fontes
  variáveis.
- **Consequências:** a lista de divergência (RF10) nunca inclui regras/fontes
  fixas — comportamento esperado, não uma lacuna.

### ADR-003 — Métricas por mês calculadas em memória sobre os dados já lidos (atende: RF01, RF03, RF04, RF05, RF07, RF08)
- **Contexto:** `buscarResumoMensal` já lê todas as `transactions` do horizonte
  numa única consulta; cada métrica nova poderia virar uma query própria ao
  Supabase.
- **Decisão:** todas as métricas por mês (exceto `divergencias` e `acumulado_ano`,
  que exigem dados fora do horizonte de meses) são derivadas do mesmo array de
  linhas já buscado, sem SELECTs adicionais.
- **Motivo:** volume baixo de dados (PRD RNF01, free tier) — multiplicar
  round-trips ao banco por métrica é complexidade e custo desnecessários quando o
  dado já está em memória na mesma função.
- **Consequências:** `buscarResumoMensal` cresce em responsabilidade; aceitável no
  volume atual — se ficar difícil de ler, dividir em funções auxiliares internas
  (não em queries novas) é a extensão natural, não uma reversão desta decisão.

### ADR-004 — Composição de despesas usa `recurring_rules.tipo_valor` via FK existente, sem coluna nova em `transactions` (atende: RF03)
- **Contexto:** era preciso saber se uma despesa é fixa ou variável para separar
  os totais pedidos (RF03).
- **Decisão:** classificação via `transactions.recurring_rule_id` →
  `recurring_rules.tipo_valor`, dado já existente; nenhuma coluna nova.
- **Motivo:** toda despesa do sistema é originada de uma `recurring_rule` (PRD:
  sem lançamento avulso) — duplicar esse dado em `transactions` seria redundante.
- **Consequências:** se o produto passar a permitir despesa avulsa sem
  `recurring_rule_id` (hoje fora de escopo), essa transação ficaria sem
  classificação fixo/variável — exigiria revisitar esta decisão numa spec futura.

### ADR-005 — Concentração de renda calculada sobre valor bruto, não valor líquido (atende: RF07)
- **Contexto:** `SaldoMensal.receita` (já existente, spec 005) usa valor líquido;
  era preciso decidir a base de cálculo da concentração de renda.
- **Decisão:** `concentracao_renda_percentual` usa `valor` (bruto) de cada
  transação de receita, não `valor_liquido`.
- **Motivo:** concentração de renda mede risco de negócio (depender de um único
  cliente/fonte), que existe independentemente de quanto imposto incide sobre
  aquele valor — misturar com o valor líquido acoplaria duas perguntas diferentes
  num único número.
- **Consequências:** `concentracao_renda_percentual` e `taxa_poupanca_percentual`
  usam bases diferentes (bruta vs. líquida) — documentado no contrato da API para
  não confundir na leitura do dashboard.

## Riscos e trade-offs

- **Risco:** transações materializadas antes desta spec não têm `valor_projetado`
  — a lista de divergência (RF10) fica vazia até o usuário confirmar novas
  transações geradas após a implementação. → Mitigação: nenhuma automática
  (aceito pelo usuário); RF11 já trata o caso sem erro.
- **Risco:** com uma única fonte de renda ativa (cenário comum hoje), a
  concentração de renda será sempre ~100% — pode parecer um alerta quando na
  verdade é o estado normal do usuário. → Mitigação: nenhuma automática; é
  comportamento correto, não um bug — considerar copy explicativo na UI durante a
  implementação.
- **Risco:** `percentual_confirmado` será sempre 0% para meses futuros distantes
  (ainda não venceram), o que pode ser mal interpretado. → Mitigação: exibir
  sempre junto com o `mes_referencia`, deixando claro que meses futuros começam
  em 0% por definição.
- **Risco (já sinalizado no PRD, reforçado aqui):** sem testes automatizados, todo
  cálculo de percentual/divisão é a parte mais arriscada de quebrar
  silenciosamente. → Mitigação: RF02/RF06 exigem tratamento explícito de
  indisponibilidade; `sdd-exec` deve revisar cada fórmula com atenção redobrada
  (skill `projecao-financeira`).

## Critérios de aceitação

- [ ] (RF01) O sistema DEVE exibir a carga tributária efetiva de cada mês do
  horizonte.
- [ ] (RF02) SE um mês não tiver receita, ENTÃO a carga tributária DEVE ser
  exibida como indisponível, sem erro de divisão por zero.
- [ ] (RF03) O sistema DEVE exibir o total de despesas fixas e variáveis por mês.
- [ ] (RF04) O sistema DEVE exibir a distribuição percentual de despesas por
  categoria, por mês.
- [ ] (RF05) O sistema DEVE exibir a taxa de poupança por mês.
- [ ] (RF06) SE a receita líquida de um mês for zero, ENTÃO a taxa de poupança
  DEVE ser exibida como indisponível, sem erro de divisão por zero.
- [ ] (RF07) O sistema DEVE exibir a concentração de renda por mês.
- [ ] (RF08) O sistema DEVE exibir o percentual de transações confirmadas vs.
  total, por mês.
- [ ] (RF09) QUANDO uma transação de regra/fonte variável for gerada, o sistema
  DEVE gravar `valor_projetado`, que NUNCA é sobrescrito por confirmação de
  pagamento posterior.
- [ ] (RF10) O sistema DEVE exibir a divergência percentual média por
  regra/fonte variável, a partir de transações confirmadas.
- [ ] (RF11) SE uma regra/fonte variável não tiver transação confirmada com
  `valor_projetado`, ENTÃO ela DEVE ser omitida da lista de divergência, sem erro.
- [ ] (RF12) O sistema DEVE exibir o acumulado do ano corrente (receita, despesa,
  saldo) considerando só transações reais confirmadas.

## Plano de implementação

1. Rodar manualmente no Supabase: `ALTER TABLE transactions ADD COLUMN
   valor_projetado numeric NULL`.
2. Atualizar `lib/schemas/transacao.schema.ts` (`TransacaoSchema`) incluindo
   `valor_projetado`.
3. Atualizar `lib/actions/materializar-projecao.ts` para popular
   `valor_projetado` ao gerar transação de regra/fonte de tipo variável (ADR-001,
   ADR-002).
4. Estender `lib/queries/projecao.ts`: novos campos em `SaldoMensal` (RF01–RF08,
   ADR-003, ADR-004, ADR-005) e novas funções para `divergencias` (RF10, RF11) e
   `acumulado_ano` (RF12), sem alterar os campos já existentes de `ResumoMensal`.
5. Atualizar `hooks/use-projecao.ts` com os tipos estendidos.
6. Criar os componentes de visualização novos em `components/dashboard/`
   (indicadores de carga tributária, composição de despesas, taxa de poupança,
   concentração de renda, confiabilidade da projeção, lista de divergência, card
   de acumulado do ano), seguindo o padrão SVG/CSS próprio já estabelecido.
7. Atualizar `app/(dashboard)/page.tsx` incluindo os blocos novos, mantendo os já
   existentes (spec 005/006) intactos.
8. Verificar manualmente (sem testes automatizados, ver Restrições do PRD): cada
   percentual novo bate com uma conta manual a partir das transações reais/
   geradas do mês; nenhuma tela quebra com divisão por zero (mês sem receita, mês
   sem despesa); `valor_projetado` permanece inalterado após marcar uma transação
   como paga com valor ajustado; a lista de divergência aparece só depois de
   confirmar pelo menos uma transação de regra/fonte variável gerada após esta
   implementação.

## Skills relacionadas

- `.agents/skills/projecao-financeira/` — regra central desta spec: toda métrica
  nova deriva de dados já materializados, sem recalcular a lógica de projeção
  existente.
- `.agents/skills/database/` — `ALTER TABLE` manual para `valor_projetado`, mesmo
  padrão das specs 003–005; RLS herdada sem mudança de policy.
- `.agents/skills/arquitetura/` — extensão de query/Route Handler existente, sem
  novo endpoint.
- `.agents/skills/seguranca/` — nenhuma superfície nova de segurança; RLS por
  `user_id` já cobre `transactions`.
- `.agents/skills/tecnologias/tanstack/` — `hooks/use-projecao.ts` estendido.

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
