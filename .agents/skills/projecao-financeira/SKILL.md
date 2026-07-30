---
name: projecao-financeira
description: >-
  Regras de negócio da projeção financeira do Guardadinho — materialização
  de recurring_rules e income_sources em transactions futuras, estimativa
  de contas variáveis pela média histórica, e cálculo de valor_liquido por
  vigência tributária. Use ao implementar ou alterar o endpoint de
  projeção, o cálculo de saldo projetado, ou qualquer lógica que decida
  "quanto vai sobrar" ou "quanto varia" mês a mês. É a lógica mais
  arriscada de dar errado silenciosamente no projeto — sem testes
  automatizados, revise com atenção redobrada.
---

# Projeção financeira

## Visão geral

Esta é a funcionalidade central do produto (ver `.spec/prd.md` → Objetivo):
dado um mês inicial e N meses futuros, o sistema materializa em
`transactions` (`pago = false`, `origem = 'gerado'`) as entradas esperadas
de despesa e receita, e a partir daí calcula saldo projetado e variação de
gastos.

## Regras (faça)

- Implemente a materialização como uma função pura de negócio em
  `lib/actions/materializar-projecao.ts`, chamada por
  `app/api/projecao/route.ts` (POST) — nunca por trigger ou view
  materializada no Postgres (ADR-001 em `.spec/prd.md`).
- Para cada `recurring_rule` ativa (`ativo = true`) dentro do intervalo
  `data_inicio`/`data_fim`, gere uma `transaction` por mês do intervalo
  solicitado:
  - `tipo_valor = 'fixo'` → usa `valor_fixo` diretamente.
  - `tipo_valor = 'variavel'` → calcula a média das últimas N transações
    reais (`pago = true`) com o mesmo `recurring_rule_id`, e usa essa
    média como `valor` projetado (RF03).
  - Regra/fonte variável **sem histórico** naquele mês: pule só aquele
    item (não gere a transação) e acumule um aviso em vez de interromper
    a materialização inteira (ADR-019 em `.spec/prd.md`) — ver exemplo
    abaixo.

  ```ts
  async function materializarMes(regra: RecurringRule, mes: string, avisos: string[]) {
    if (regra.tipo_valor === "fixo") return criarTransacao(regra, mes, regra.valor_fixo!);
    const ultimas = await buscarUltimasTransacoesReais(regra.id, 3); // N configurável
    if (ultimas.length === 0) {
      avisos.push(`Regra "${regra.nome}" sem histórico real — pulada em ${mes}`);
      return; // pula só este item, a materialização das demais regras continua
    }
    return criarTransacao(regra, mes, media(ultimas.map((t) => t.valor)));
  }
  ```

  O mesmo padrão vale para `income_sources` `tipo_valor = variavel`
  (`nota_fiscal`/`mei`) e para vigência de `pj_tax_config` ausente num mês
  do cenário — cada caso gera seu próprio aviso e pula só aquela linha,
  nunca lança um erro que aborta a requisição inteira.
- Para cada `income_source` ativa, gere uma `transaction` de receita por
  mês, calculando `valor_liquido` a partir da `pj_tax_config` **vigente
  naquele `mes_referencia`** (RF04) — não use sempre a vigência atual, use
  a vigente no mês projetado. Fontes `outro`/`clt` (e, quando aplicável,
  `mei`) não passam por `pj_tax_config` — usam `valor_liquido` informado
  diretamente (ADR-052).
- **Antes de inserir**, verifique se já existe uma `transaction`
  `origem = 'gerado'` para aquele `mes_referencia` + `recurring_rule_id` (ou
  `income_source_id`/`divida_id`) — se existir, não duplique (RF02). Trate
  reprocessar o mesmo mês como uma operação idempotente (upsert ou skip).
- Dívidas materializam pelo mesmo caminho de `recurring_rules`, via
  `divida_id`, até atingir `quantidade_parcelas` (janela fixa, não
  `data_fim` opcional; ADR-036).
- Calcule o saldo projetado por mês como
  `soma(valor_liquido ou valor de receita) - soma(valor de despesa)`, e a
  variação percentual por categoria comparando com a média móvel dos 3–6
  meses anteriores de transações reais (RF06).
- Criação/edição de `recurring_rules`/`dividas` que precisa materializar
  ou propagar valor para `transactions` já geradas usa uma função RPC
  dedicada para atomicidade real (`fn_upsert_recurring_rule`,
  `fn_upsert_divida`) — ver skill `database` para o padrão RPC completo.

## Motor paralelo do Simulador (lib/queries/simulador-projecao.ts)

O Simulador (spec 025) tem seu **próprio** motor de cálculo
(`calcularProjecaoCenario`), deliberadamente separado deste
(`materializar-projecao.ts`) — não reaproveita a mesma função, porque o
Simulador nunca grava em `transactions`/`dividas` reais e projeta um
horizonte (até 120 meses) muito maior que a materialização real (ADR-002 e
ADR-093 em `.spec/prd.md`). Na prática, ele **duplica** a mesma regra de
negócio central desta skill: `tipo_valor = fixo` usa o valor direto,
`variavel` usa a média das últimas transações reais confirmadas (RF03), e
receita `nota_fiscal` usa `pj_tax_config` vigente no mês (RF04). A
diferença é que o Simulador calcula a média **uma única vez** por
requisição e a trata como constante em todo o horizonte (ADR-095), em vez
de recalcular por mês.

- Se mudar a fórmula de estimativa por média histórica (RF03) ou o cálculo
  de `valor_liquido` (RF04) aqui, replique a mudança em
  `lib/queries/simulador-projecao.ts` — as duas implementações **podem
  divergir silenciosamente** se só uma for atualizada; risco aceito e
  registrado no ADR-002 da spec 025, mas exige atenção manual a cada
  alteração (sem testes automatizados no projeto).
- O Simulador também retorna `avisos: string[]` quando uma regra/fonte
  variável não tem histórico confirmado, ou quando falta `pj_tax_config`
  vigente para um mês — mesmo espírito do padrão de avisos desta skill
  (ADR-019), mas em uma função e um array de avisos **separados** do
  endpoint real de projeção (ADR-102 em `.spec/prd.md`).

## Anti-padrões (não faça)

- Não lance um erro que aborta a materialização inteira por causa de uma
  única regra/fonte sem histórico — pule só aquele item e reporte via
  `avisos: string[]` na resposta do endpoint (ADR-019); falha parcial é
  preferível a bloquear todas as demais regras/fontes por causa de uma.
- Não recalcule `valor_liquido` de uma `transaction` já existente quando a
  `pj_tax_config` mudar — cada transação carrega o valor calculado com a
  vigência da época (RF05); só transações **novas** usam a vigência atual.
- Não misture a materialização de projeção com a listagem/exibição do
  dashboard — materializar é uma ação explícita (o usuário pede a
  projeção), exibir é uma leitura simples das `transactions` já existentes.
- Não implemente isso como view materializada, trigger de banco ou cron
  job — decisão explícita é query on-demand via Route Handler (ADR-001).

## Referências

- PRD: `.spec/prd.md` → RF02, RF03, RF04, RF05, RF06, ADR-001, ADR-019,
  ADR-036, ADR-052, ADR-093, ADR-095, ADR-101, ADR-102, Questões em aberto
  (risco de duplicidade)
- Skills relacionadas: `.agents/skills/database/`,
  `.agents/skills/arquitetura/`
