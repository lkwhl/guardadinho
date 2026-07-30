---
name: database
description: >-
  Schema Supabase/Postgres do Guardadinho — tabelas, relacionamentos, RLS e
  migrations. Use ao criar ou alterar tabelas, ao escrever queries que
  cruzam categories/recurring_rules/income_sources/pj_tax_config/
  transactions/dividas/configuracao_reserva/simulador_cenarios/
  simulador_alteracoes, ou ao decidir índices/constraints. Para as policies
  de RLS em si, ver skill seguranca; para a lógica de projeção, ver skill
  projecao-financeira.
---

# Database

## Visão geral

Nove tabelas compõem o domínio: `categories`, `recurring_rules`,
`income_sources`, `pj_tax_config`, `transactions`, `dividas`,
`configuracao_reserva`, `simulador_cenarios` e `simulador_alteracoes` —
todas com `user_id` desde o início. O schema completo, com tipos e regras
de negócio, está em `.spec/prd.md` → Modelo de dados; esta skill cobre
como trabalhar com ele. Não há diretório de migrations no repo —
alterações de schema são aplicadas manualmente no painel do Supabase
(`ALTER TABLE`), documentadas como ADR no PRD.

## Regras (faça)

- Toda tabela nova de domínio DEVE ter coluna `user_id uuid not null
  references auth.users(id)` e RLS habilitado (ver skill `seguranca`).
- Respeite as nullabilities do modelo: `valor_fixo` só é preenchido quando
  `recurring_rules.tipo_valor = 'fixo'`; `valor_liquido` só é calculado
  quando a `transaction` tem `income_source_id` preenchido.
- `pj_tax_config` é **versionada por vigência** — nunca faça `UPDATE` no
  percentual de um registro com `vigencia_fim` já definida; para mudar o
  percentual, feche a vigência atual (`vigencia_fim = hoje`) e insira uma
  nova linha com `vigencia_inicio` no dia seguinte.

  ```sql
  update pj_tax_config
    set vigencia_fim = current_date
    where vigencia_fim is null and user_id = auth.uid();

  insert into pj_tax_config (user_id, vigencia_inicio, inss_percentual, simples_percentual)
    values (auth.uid(), current_date + 1, 0.11, 0.06);
  ```

- Ao buscar a vigência aplicável a um `mes_referencia`, filtre por
  `vigencia_inicio <= mes AND (vigencia_fim IS NULL OR vigencia_fim >= mes)`.
- Use `mes_referencia` (string `"YYYY-MM"`) para agrupar/filtrar por mês —
  é o campo pensado para isso, não derive o mês a partir de `data` em toda
  query (evita bugs de fuso horário; ver skill `tecnologias/nextjs` sobre
  timezone).
- Prefira `select` explícito de colunas em queries que alimentam o
  dashboard, evitando `select("*")` quando só um subconjunto é usado.
- Quando uma escrita precisar de atomicidade real entre a tabela de
  domínio e `transactions` (ex.: criar/editar `recurring_rules`/`dividas`
  materializa parcelas futuras na mesma operação), crie uma função RPC no
  Postgres (`fn_upsert_recurring_rule`, `fn_upsert_divida`,
  `fn_editar_receita_em_massa`, `fn_quitar_antecipadamente_divida`),
  chamada explicitamente via `supabase.rpc(...)` a partir do Route
  Handler — nunca como trigger automático. O client Supabase (JS) não
  garante transação atômica multi-tabela sem uma função de banco (ver
  ADR-057 em `.spec/prd.md`).

## Anti-padrões (não faça)

- Não sobrescreva um `pj_tax_config` existente para "corrigir" o
  percentual — isso recalcularia silenciosamente `valor_liquido` de meses
  passados (viola RF05). Sempre feche a vigência e crie uma nova linha.
- Não derive `tipo` (`receita`/`despesa`) a partir do sinal de `valor` —
  é uma coluna própria e explícita no modelo.
- Não crie uma nova tabela para "histórico" de transações geradas — o
  próprio `transactions.origem = 'gerado'` + `pago = false` já representa
  isso (ver skill `projecao-financeira`).
- Não adicione um novo valor válido a uma coluna do tipo "enum de texto"
  (`tipo`, `fonte_tipo`, `recorrencia` etc.) só no código/schema zod sem
  também atualizar o `CHECK` constraint da coluna no Supabase — como não
  há migrations automatizadas, é fácil esquecer o `ALTER TABLE ... DROP/ADD
  CONSTRAINT` e só descobrir em produção quando o `insert` falhar com um
  erro genérico (aconteceu ao adicionar `informar_renda` a
  `simulador_alteracoes.tipo`, ver ADR-101 em `.spec/prd.md`). Sempre que
  um enum ganhar um valor novo, procure o `CHECK` correspondente e
  atualize-o na mesma tarefa.

## Referências

- PRD: `.spec/prd.md` → Modelo de dados, RF04, RF05
- Skills relacionadas: `.agents/skills/seguranca/`,
  `.agents/skills/projecao-financeira/`,
  `.agents/skills/tecnologias/supabase/`
