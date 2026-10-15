# Spec 034 — Impostos como despesa: fim da configuração tributária

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia.

| Campo | Valor |
|-------|-------|
| ID | 034 |
| Slug | `impostos-como-despesa` |
| Status | Concluída |
| Criada em | 2026-10-14 |
| Atualizada em | 2026-10-14 |
| Responsável | Usuário (dono do produto) |

## Objetivo

Fazer a receita PJ e os impostos refletirem os valores reais. Em vez de o sistema
calcular a receita líquida a partir de percentuais de INSS/Simples e pró-labore
(configuração tributária), o usuário lança o **total da nota** como receita e cada
**imposto como uma conta recorrente de despesa** com subtipo "Impostos", confirmando o
valor real todo mês.

## Contexto

- Hoje a receita `nota_fiscal` ("PJ (ME)") tem `valor_bruto` e o sistema calcula
  `transactions.valor_liquido` com `calcularReceitaLiquida`
  (`src/lib/actions/calcular-receita-liquida.ts`) usando a vigência de
  `pj_tax_config` do mês (PRD RF04/RF05, ADR-010/013/014/016/018). O cálculo se
  repete em: materialização (`materializar-projecao.ts`), confirmar pagamento
  (`actions/transacoes.ts`), edição de receita em massa (RPC
  `fn_editar_receita_em_massa`, spec 014), cenário de Gerar projeção e no motor do
  Simulador (`queries/simulador-projecao.ts`).
- O usuário relata que o valor calculado **está sempre incorreto** — os impostos
  reais não seguem a fórmula.
- Todas as leituras de receita usam `valor_liquido ?? valor` (dashboard, dia a dia,
  simulador, fluxo de caixa), então transações novas com `valor_liquido = null`
  passam a contar o `valor` sem mudar os leitores.
- Contas recorrentes variáveis sem nenhuma transação confirmada são puladas na
  projeção com aviso (ADR-019) — um imposto recém-cadastrado ficaria fora dos meses
  futuros.
- A spec 032 introduz `categories.subtipo`; esta spec acrescenta "Impostos" à lista
  de despesa e retira do menu o item Configuração tributária que a 032 posicionou no
  grupo secundário.
- A remoção dos tipos MEI/CLT/Outros **não** é tratada aqui — pertence à spec 027.

## Escopo

**Dentro do escopo**
- Remoção completa (código) da configuração tributária: página, API, actions,
  queries, schema, hook, componentes, função de cálculo e item de menu.
- Fonte de renda PJ (ME) com um único valor: o total da nota.
- Materialização, confirmar pagamento, edição em massa, cenário de Gerar projeção e
  Simulador tratando a receita PJ pelo valor total, sem cálculo de imposto.
- Novo subtipo de despesa "Impostos".
- Campo opcional "valor estimado" em contas recorrentes variáveis, usado enquanto não
  houver lançamento confirmado.
- Migração única: receitas PJ futuras não pagas passam a contar o valor total.
- Remoção do `detalhamento` (INSS/Simples) anexado às transações.

**Fora do escopo**
- Alterar fontes MEI, CLT e Outros (continuam com valor líquido direto) — spec 027.
- Criar automaticamente categoria ou contas recorrentes de imposto — o usuário
  cadastra manualmente.
- Alterar transações confirmadas do passado (receitas antigas mantêm o
  `valor_liquido` gravado; o histórico não muda).
- DROP da tabela `pj_tax_config` ou das colunas `income_sources.valor_liquido`,
  `transactions.valor_liquido`, `transactions.fonte_tipo`.
- Calcular impostos automaticamente de qualquer forma (percentual, alíquota, DAS).
- Mudanças no dashboard além das decorrentes dos leitores existentes (layout é da
  spec 033).

## Histórias de usuário

- **HU01** — Como usuário PJ, quero cadastrar minha fonte de renda pelo total da
  nota, para que a projeção use o valor que eu realmente faturo.
- **HU02** — Como usuário, quero registrar cada imposto como conta recorrente com
  subtipo "Impostos", para lançar o valor real todo mês e ver os impostos como
  despesa.
- **HU03** — Como usuário, quero informar um valor estimado para uma conta variável
  nova, para que ela já apareça na projeção antes do primeiro lançamento real.
- **HU04** — Como usuário, quero que a configuração tributária deixe de existir, para
  não manter percentuais que geram valores errados.
- **HU05** — Como usuário, quero que meus meses passados não mudem, para manter o
  histórico confiável.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário autenticado | Cadastra fonte PJ pelo total, cria contas de imposto, confirma valores reais |
| Sistema (materialização) | Gera receitas PJ pelo total e despesas de imposto pela média/estimativa |

## Requisitos Funcionais (EARS)

### Fim da configuração tributária

- **RF01** (HU04) — O sistema NÃO DEVE oferecer a tela de Configuração tributária,
  seu item de menu nem seus endpoints; a rota `/configuracao-tributaria` e
  `/api/configuracao-tributaria` DEVEM responder 404. _(ubíquo)_
- **RF02** (HU04) — O sistema NÃO DEVE calcular imposto, pró-labore ou receita
  líquida em nenhum fluxo (materialização, confirmar pagamento, edição em massa,
  Gerar projeção, Simulador). _(ubíquo)_
- **RF03** (HU04) — O sistema NÃO DEVE mais exibir avisos de "sem configuração
  tributária vigente" nem bloquear operações por falta dela. _(ubíquo)_

### Receita PJ pelo total

- **RF04** (HU01) — O sistema DEVE exigir, para fonte PJ (ME) fixa, um único valor
  rotulado "Valor total da nota". _(ubíquo)_
- **RF05** (HU01) — QUANDO o sistema materializar uma receita de fonte PJ (ME), DEVE
  gravar como valor o total da nota (fixa) ou a média dos 3 últimos recebimentos
  confirmados (variável), sem valor líquido calculado. _(evento)_
- **RF06** (HU01) — QUANDO o usuário confirmar o recebimento de uma receita PJ (ME),
  o sistema DEVE registrar apenas o valor informado, sem recálculo. _(evento)_
- **RF07** (HU01) — QUANDO o usuário editar em massa o valor de receitas PJ (ME), o
  sistema DEVE aplicar o novo valor diretamente às receitas elegíveis. _(evento)_
- **RF08** (HU01) — QUANDO o usuário gerar projeção com cenário PJ (ME), ou usar
  `informar_renda` / fonte PJ no Simulador, o sistema DEVE usar o valor informado
  como receita do mês, sem imposto. _(evento)_
- **RF09** (HU05) — O sistema DEVE continuar contando, para receitas que já possuem
  valor líquido gravado, o valor líquido (preservando o histórico). _(ubíquo)_
- **RF10** (HU01) — QUANDO a migração desta spec for aplicada, o sistema DEVE fazer
  as receitas de fontes PJ (ME) com `pago = false` passarem a contar o valor total
  (sem valor líquido), sem alterar receitas confirmadas. _(evento)_

### Impostos como despesa

- **RF11** (HU02) — O sistema DEVE oferecer "Impostos" como subtipo de categoria de
  despesa, além da lista da spec 032. _(ubíquo)_
- **RF12** (HU03) — ONDE uma conta recorrente variável tiver valor estimado
  informado, o sistema DEVE usá-lo como valor projetado enquanto a conta não tiver
  nenhuma transação confirmada. _(opcional)_
- **RF13** (HU03) — QUANDO a conta recorrente variável tiver ao menos uma transação
  confirmada, o sistema DEVE projetar pela média das últimas transações confirmadas
  (PRD RF03), ignorando o valor estimado. _(evento)_
- **RF14** (HU03) — SE uma conta recorrente variável não tiver transação confirmada
  nem valor estimado, ENTÃO o sistema DEVE pular a conta com aviso, como hoje
  (ADR-019). _(indesejado)_
- **RF15** (HU03) — O sistema DEVE aceitar valor estimado apenas em contas
  variáveis, maior que zero, e opcional. _(ubíquo)_
- **RF16** (HU03) — O Simulador DEVE usar a mesma regra de RF12–RF14 para contas
  variáveis (média congelada ou, sem histórico, valor estimado). _(ubíquo)_

## Requisitos Não-Funcionais

- **RNF01** — Herda as restrições do PRD (→ Restrições): sem alvo numérico, free
  tier, timezone `America/Sao_Paulo`.
- **RNF02** — Validação via zod compartilhado form ↔ Route Handler (PRD RNF02) para o
  novo valor estimado e para o formulário de fonte.
- **RNF03** — Nenhuma migração destrutiva: nenhuma tabela/coluna apagada; a única
  alteração de dados é RF10, restrita a receitas PJ não pagas (PRD → Restrições,
  Execução da IA).
- **RNF04** — A RPC `fn_editar_receita_em_massa` redefinida e a lógica de catch-up de
  `fn_upsert_recurring_rule` DEVEM permanecer atômicas.
- **RNF05** — Após a remoção, nenhum import de módulos de configuração tributária
  pode restar (`npm run typecheck` e `npm run lint` passam).

## Design técnico

- **Remoção (apagar):**
  `src/app/(dashboard)/configuracao-tributaria/page.tsx`,
  `src/app/api/configuracao-tributaria/route.ts`, `src/lib/actions/pj-tax-config.ts`,
  `src/lib/queries/pj-tax-config.ts`, `src/lib/schemas/pj-tax-config.schema.ts`,
  `src/hooks/use-pj-tax-config.ts`, `src/components/configuracao-tributaria/*`,
  `src/lib/actions/calcular-receita-liquida.ts`; item e ícone `Percent` em
  `sidebar.tsx`.
- **Materialização** (`materializar-projecao.ts`): ramo `nota_fiscal` grava
  `valor = valor_bruto` (fixa) ou média de `valor` (variável) e `valor_liquido =
  null`; ramo do cenário idem. Ramo de `recurring_rules` variável: média → se sem
  histórico, `valor_estimado` → se ausente, pula com aviso. `valor_projetado`
  continua guardando a estimativa usada (ADR-027).
- **Confirmar pagamento** (`actions/transacoes.ts`, `confirmar-pagamento-dialog.tsx`):
  `nota_fiscal`/null deixa de recalcular; MEI/CLT/Outros mantêm o valor líquido
  manual (ADR-056).
- **Edição em massa**: redefinir `fn_editar_receita_em_massa` para o ramo
  `nota_fiscal`/null gravar só `valor` e `valor_liquido = null`; remover `GA002` e a
  mensagem correspondente em `actions/receita-em-massa.ts`.
- **Gerar projeção** (`gerar-projecao-dialog.tsx`, `projecao.schema.ts`): cenário PJ
  usa o valor total.
- **Simulador** (`simulador-projecao.ts`, `alteracao-form.tsx`,
  `simulador.schema.ts`): base PJ = total; `informar_renda` PJ = total sem imposto;
  remover avisos de vigência; contas variáveis sem histórico usam `valor_estimado`.
- **Transações** (`queries/transacoes.ts`): remover `detalhamento` e o tipo
  `TransacaoComDetalhamento` (substituir pelo tipo base nos 3 consumidores).
- **Fontes de renda** (`fonte-renda-form-dialog.tsx`, `fontes-renda-table.tsx`,
  `arquivo/page.tsx`): rótulo "Valor total da nota" para PJ (ME); coluna "Valor
  bruto" renomeada.
- **Contas recorrentes** (`regra.schema.ts`, form, actions, queries,
  `fn_upsert_recurring_rule`): novo campo `valor_estimado`.
- **Subtipo** "Impostos": acrescentar à lista fixa da spec 032 e à CHECK.
- **Documentação** (via `sdd-exec`): `projecao-financeira` e `database` skills,
  PRD (RF04/RF05, modelo de dados).

### Contratos (API / dados)

DDL (manual no Supabase, skill `database`):

```sql
alter table recurring_rules add column valor_estimado numeric
  check (valor_estimado is null or valor_estimado > 0);

-- emenda à CHECK da spec 032: acrescentar 'impostos' aos subtipos de despesa
alter table categories drop constraint categories_subtipo_check;
alter table categories add constraint categories_subtipo_check check (
  (tipo = 'despesa' and subtipo in ('casa','divida','saude','alimentacao',
     'transporte','lazer','assinaturas','educacao','impostos','outros'))
  or (tipo = 'receita' and subtipo in ('pagamento','extra','rendimentos','outros'))
);

-- RF10: receitas PJ futuras não pagas passam a contar o total
update transactions set valor_liquido = null
 where tipo = 'receita' and pago = false
   and (fonte_tipo = 'nota_fiscal' or fonte_tipo is null)
   and income_source_id is not null;
```

`POST /api/regras` · `PATCH /api/regras/[id]`:

```json
{ "nome": "DAS", "categoria_id": "uuid", "tipo_valor": "variavel",
  "valor_fixo": null, "valor_estimado": 1450.0, "dia_vencimento": 20, "...": "..." }
```

`POST /api/transacoes/receita-em-massa` (PJ): `valor_liquido` deixa de ser aceito
para `nota_fiscal`; só `valor`.

`PATCH /api/transacoes/[id]` (confirmar receita PJ): só `valor`.

Remoção: `GET/POST/PATCH/DELETE /api/configuracao-tributaria`.

#### SQL final das RPCs (aplicado manualmente no Supabase)

`fn_upsert_recurring_rule` ganha `p_valor_estimado` (catch-up de conta variável sem
histórico usa o estimado); `fn_editar_receita_em_massa` deixa de ler `pj_tax_config`;
`fn_quitar_antecipadamente_divida` passa a somar `parcelas_pagas_ajuste` (pendência da
spec 032).

```sql
-- Spec 034 — parte 2: redefinição das RPCs (aplicar depois da parte 1).

-- 1) fn_upsert_recurring_rule com p_valor_estimado (RF12-RF15).
--    A assinatura muda: remover a versão antiga para não haver sobrecarga ambígua.
drop function if exists public.fn_upsert_recurring_rule(
  uuid, uuid, text, text, numeric, integer, text, date, date, boolean
);

create or replace function public.fn_upsert_recurring_rule(
  p_id uuid,
  p_categoria_id uuid,
  p_nome text,
  p_tipo_valor text,
  p_valor_fixo numeric,
  p_valor_estimado numeric,
  p_dia_vencimento integer,
  p_frequencia text,
  p_data_inicio date,
  p_data_fim date,
  p_ativo boolean
)
 returns recurring_rules
 language plpgsql
as $function$
declare
  v_user_id uuid := auth.uid();
  v_old public.recurring_rules;
  v_row public.recurring_rules;
  v_reativada boolean := false;
  v_valor_mudou boolean := false;
  v_valor_catch_up numeric;
  v_horizonte text;
  v_mes text;
  v_mes_atual text := to_char(current_date, 'YYYY-MM');
  v_ultimo_dia date;
  v_dia_clamped int;
  v_data date;
begin
  if p_id is not null then
    select * into v_old from public.recurring_rules
      where id = p_id and user_id = v_user_id;

    if v_old.id is null then
      raise exception 'Regra não encontrada';
    end if;

    update public.recurring_rules set
      categoria_id = p_categoria_id,
      nome = p_nome,
      tipo_valor = p_tipo_valor,
      valor_fixo = case when p_tipo_valor = 'fixo' then p_valor_fixo else null end,
      valor_estimado = case when p_tipo_valor = 'variavel' then p_valor_estimado else null end,
      dia_vencimento = p_dia_vencimento,
      frequencia = p_frequencia,
      data_inicio = p_data_inicio,
      data_fim = p_data_fim,
      ativo = p_ativo
    where id = p_id and user_id = v_user_id
    returning * into v_row;

    v_reativada := (v_old.ativo = false and p_ativo = true);
    v_valor_mudou := (
      v_old.tipo_valor = 'fixo' and p_tipo_valor = 'fixo'
      and v_old.valor_fixo is distinct from p_valor_fixo
    );
  else
    insert into public.recurring_rules (
      categoria_id, nome, tipo_valor, valor_fixo, valor_estimado, dia_vencimento,
      frequencia, data_inicio, data_fim, ativo, user_id
    ) values (
      p_categoria_id, p_nome, p_tipo_valor,
      case when p_tipo_valor = 'fixo' then p_valor_fixo else null end,
      case when p_tipo_valor = 'variavel' then p_valor_estimado else null end,
      p_dia_vencimento, p_frequencia, p_data_inicio, p_data_fim, p_ativo, v_user_id
    )
    returning * into v_row;

    v_reativada := p_ativo;
  end if;

  -- Catch-up de materialização: regra fixa usa valor_fixo; regra variável só
  -- quando tem valor_estimado e nenhuma transação confirmada (RF12, spec 034).
  -- Variável com histórico continua sendo projetada pela média em "Gerar projeção".
  if v_row.tipo_valor = 'fixo' then
    v_valor_catch_up := v_row.valor_fixo;
  elsif v_row.valor_estimado is not null and not exists (
    select 1 from public.transactions
    where recurring_rule_id = v_row.id and pago = true
  ) then
    v_valor_catch_up := v_row.valor_estimado;
  end if;

  if v_reativada and v_valor_catch_up is not null then
    select max(mes_referencia) into v_horizonte
      from public.transactions
      where user_id = v_user_id and origem = 'gerado';

    if v_horizonte is not null then
      for v_mes in
        select to_char(d, 'YYYY-MM')
        from generate_series(
          date_trunc('month', current_date),
          date_trunc('month', to_date(v_horizonte || '-01', 'YYYY-MM-DD')),
          interval '1 month'
        ) as d
      loop
        if v_mes < v_mes_atual then
          continue;
        end if;

        if v_row.data_inicio > (
          date_trunc('month', to_date(v_mes || '-01', 'YYYY-MM-DD')) + interval '1 month - 1 day'
        )::date then
          continue;
        end if;

        if v_row.data_fim is not null
           and v_row.data_fim < to_date(v_mes || '-01', 'YYYY-MM-DD') then
          continue;
        end if;

        if exists (
          select 1 from public.transactions
          where recurring_rule_id = v_row.id
            and mes_referencia = v_mes
            and origem = 'gerado'
        ) then
          continue;
        end if;

        v_ultimo_dia := (
          date_trunc('month', to_date(v_mes || '-01', 'YYYY-MM-DD')) + interval '1 month - 1 day'
        )::date;
        v_dia_clamped := least(v_row.dia_vencimento, extract(day from v_ultimo_dia)::int);
        v_data := date_trunc('month', to_date(v_mes || '-01', 'YYYY-MM-DD'))::date
                  + (v_dia_clamped - 1);

        insert into public.transactions (
          categoria_id, recurring_rule_id, income_source_id, divida_id,
          data, mes_referencia, valor, valor_liquido, valor_projetado,
          tipo, pago, origem, fonte_tipo, user_id
        ) values (
          v_row.categoria_id, v_row.id, null, null,
          v_data, v_mes, v_valor_catch_up, null,
          case when v_row.tipo_valor = 'variavel' then v_valor_catch_up else null end,
          'despesa', false, 'gerado', null, v_user_id
        );
      end loop;
    end if;
  end if;

  -- RF05 (spec 013): propagação de valor para transações futuras não pagas
  if v_valor_mudou then
    update public.transactions
      set valor = v_row.valor_fixo
      where recurring_rule_id = v_row.id
        and pago = false
        and origem = 'gerado'
        and mes_referencia >= v_mes_atual
        and user_id = v_user_id;
  end if;

  return v_row;
end;
$function$;

-- 2) fn_editar_receita_em_massa sem cálculo tributário (RF07). Mesma assinatura.
create or replace function public.fn_editar_receita_em_massa(
  p_income_source_id uuid,
  p_mes_inicio text,
  p_mes_fim text,
  p_valor numeric,
  p_valor_liquido numeric
)
 returns integer
 language plpgsql
as $function$
declare
  v_user_id uuid := auth.uid();
  v_mes_atual text := to_char(current_date, 'YYYY-MM');
  v_mes_inicio_efetivo text := greatest(p_mes_inicio, v_mes_atual);
  v_count integer;
begin
  if p_mes_fim < v_mes_inicio_efetivo then
    return 0;
  end if;

  if p_valor_liquido is null and exists (
    select 1 from public.transactions
    where user_id = v_user_id
      and tipo = 'receita'
      and origem = 'gerado'
      and pago = false
      and mes_referencia >= v_mes_inicio_efetivo
      and mes_referencia <= p_mes_fim
      and income_source_id is not distinct from p_income_source_id
      and fonte_tipo is not null
      and fonte_tipo <> 'nota_fiscal'
  ) then
    raise exception 'Informe o valor líquido para transações CLT/Outro no lote selecionado'
      using errcode = 'GA001';
  end if;

  -- PJ (nota_fiscal/null): só o total da nota, sem valor líquido (impostos são
  -- despesas). MEI/CLT/Outro: líquido informado.
  update public.transactions
    set valor = p_valor,
        valor_liquido = case
          when fonte_tipo is null or fonte_tipo = 'nota_fiscal' then null
          else p_valor_liquido
        end
    where user_id = v_user_id
      and tipo = 'receita'
      and origem = 'gerado'
      and pago = false
      and mes_referencia >= v_mes_inicio_efetivo
      and mes_referencia <= p_mes_fim
      and income_source_id is not distinct from p_income_source_id;

  get diagnostics v_count = row_count;
  return v_count;
end;
$function$;

-- 3) fn_quitar_antecipadamente_divida considerando parcelas_pagas_ajuste
--    (pendência da spec 032). Única mudança: contagem de parcelas pagas.
create or replace function public.fn_quitar_antecipadamente_divida(
  p_divida_id uuid,
  p_valor_abatido numeric,
  p_estrategia text default null::text,
  p_transacao_id uuid default null::uuid
)
 returns dividas
 language plpgsql
as $function$
declare
  v_divida dividas%rowtype;
  v_parcelas_pagas_antes int;
  v_parcelas_restantes_antes int;
  v_saldo_restante_atual numeric;
  v_saldo_apos numeric;
  v_parcelas_consideradas int;
  v_nova_quantidade int;
  v_novo_valor numeric;
  v_mes_atual text := to_char(current_date, 'YYYY-MM');
begin
  if p_valor_abatido <= 0 then
    raise exception 'Informe um valor maior que zero' using errcode = '22023';
  end if;

  select * into v_divida
  from dividas
  where id = p_divida_id and user_id = auth.uid()
  for update;

  if not found then
    raise exception 'Dívida não encontrada' using errcode = 'P0002';
  end if;

  if not v_divida.ativo then
    raise exception 'Dívida inativa não pode receber quitação antecipada' using errcode = '22023';
  end if;

  -- Parcelas pagas = confirmadas no app + pagas fora do app (spec 032, ADR-005).
  select count(*) + v_divida.parcelas_pagas_ajuste into v_parcelas_pagas_antes
  from transactions
  where divida_id = p_divida_id and pago = true;

  v_parcelas_restantes_antes := greatest(0, v_divida.quantidade_parcelas - v_parcelas_pagas_antes);
  v_saldo_restante_atual := v_parcelas_restantes_antes * v_divida.valor_parcela;

  if p_transacao_id is not null then
    update transactions
      set valor = p_valor_abatido, pago = true
      where id = p_transacao_id
        and divida_id = p_divida_id
        and user_id = auth.uid()
        and pago = false;

    if not found then
      raise exception 'Transação não encontrada para esta dívida' using errcode = 'P0002';
    end if;
  end if;

  v_saldo_apos := v_saldo_restante_atual - p_valor_abatido;

  if v_saldo_apos <= 0 then
    update dividas
      set quantidade_parcelas = v_parcelas_pagas_antes
        + case when p_transacao_id is not null then 1 else 0 end
      where id = p_divida_id
      returning * into v_divida;

    delete from transactions
      where divida_id = p_divida_id
        and user_id = auth.uid()
        and pago = false
        and origem = 'gerado';

    return v_divida;
  end if;

  if p_estrategia is null
    or p_estrategia not in ('manter_valor_parcela', 'manter_quantidade_parcelas')
  then
    raise exception 'Estratégia de recálculo inválida' using errcode = '22023';
  end if;

  v_parcelas_consideradas := v_parcelas_restantes_antes
    - case when p_transacao_id is not null then 1 else 0 end;

  if p_estrategia = 'manter_valor_parcela' then
    v_nova_quantidade := ceil(v_saldo_apos / v_divida.valor_parcela);
  else
    v_nova_quantidade := greatest(1, v_parcelas_consideradas);
  end if;

  v_novo_valor := round(v_saldo_apos / v_nova_quantidade, 2);

  update dividas
    set valor_parcela = v_novo_valor,
        quantidade_parcelas = (v_parcelas_pagas_antes
          + case when p_transacao_id is not null then 1 else 0 end)
          + v_nova_quantidade
    where id = p_divida_id
    returning * into v_divida;

  with futuras as (
    select id, row_number() over (order by mes_referencia asc) as rn
    from transactions
    where divida_id = p_divida_id
      and user_id = auth.uid()
      and pago = false
      and origem = 'gerado'
      and mes_referencia >= v_mes_atual
  )
  update transactions t
    set valor = v_novo_valor
    from futuras f
    where t.id = f.id and f.rn <= v_nova_quantidade;

  delete from transactions
  where id in (
    select numeradas.id
    from (
      select id, row_number() over (order by mes_referencia asc) as rn
      from transactions
      where divida_id = p_divida_id
        and user_id = auth.uid()
        and pago = false
        and origem = 'gerado'
        and mes_referencia >= v_mes_atual
    ) numeradas
    where numeradas.rn > v_nova_quantidade
  );

  return v_divida;
end;
$function$;
```

### Integrações externas

Nenhuma.

## Dependências

- **Spec 032** (subtipos de categoria e grupo secundário do menu) — implementar antes.
- Specs 003/004/005/014/024/025 (comportamentos tributários revertidos aqui).
- Spec 027 (permanece responsável pela remoção de MEI/CLT/Outros).
- Spec 033 independe desta (leitores usam `valor_liquido ?? valor`).

## Decisões técnicas (ADRs)

### ADR-001 — Remoção completa da configuração tributária, revertendo ADR-010/013/014/016/018 e RF04/RF05 do PRD (atende: RF01–RF03)
- **Contexto:** o valor líquido calculado diverge sempre do real.
- **Decisão:** apagar o código do conceito; impostos passam a ser despesas lançadas.
- **Motivo:** valores reais > fórmula aproximada. Descartadas: corrigir a fórmula
  (impostos reais variam por fatores fora do app); esconder sob feature flag (código
  sem nenhum uso restante).
- **Consequências:** o usuário precisa lançar impostos mensalmente; percentuais
  históricos ficam só no banco.

### ADR-002 — Receita PJ com valor único (total da nota) e `valor_liquido = null` nas transações novas (atende: RF04–RF08)
- **Contexto:** leitores usam `valor_liquido ?? valor`.
- **Decisão:** novas receitas PJ gravam só `valor`.
- **Motivo:** nenhum leitor precisa mudar. Descartadas: gravar `valor_liquido =
  valor` (duplicação sem ganho); nova coluna `valor` em `income_sources` (renomeação
  sem requisito — `valor_bruto` já guarda o total).
- **Consequências:** `income_sources.valor_bruto` passa a significar "total da nota"
  (só o rótulo muda).

### ADR-003 — Histórico preservado; só receitas PJ não pagas migram (atende: RF09, RF10)
- **Contexto:** receitas confirmadas guardam líquido calculado; impostos do passado
  não existem como despesa.
- **Decisão:** não tocar em confirmadas; anular `valor_liquido` só das não pagas.
- **Motivo:** sobra dos meses passados permanece igual. Descartadas: converter o
  passado criando despesas de imposto (migração grande, sem ganho para o usuário);
  recalcular tudo pelo bruto (inflaria a sobra histórica).
- **Consequências:** meses passados seguem no modelo antigo (receita líquida, sem
  despesas de imposto); a partir da migração, modelo novo.

### ADR-004 — `valor_estimado` em contas recorrentes variáveis, revertendo parcialmente ADR-019 (atende: RF12–RF16)
- **Contexto:** imposto recém-cadastrado sem histórico seria pulado na projeção.
- **Decisão:** campo opcional usado só enquanto não há transação confirmada.
- **Motivo:** projeção completa desde o primeiro dia. Descartadas: manter o pulo com
  aviso (meses futuros sem imposto); cadastrar imposto como conta fixa (perde a
  média real).
- **Consequências:** vale para toda conta variável, não só impostos; o motor do
  Simulador e a RPC de catch-up precisam da mesma regra.

### ADR-005 — Tabela e colunas tributárias mantidas no banco, sem DROP (atende: RNF03)
- **Contexto:** PRD proíbe migração destrutiva sem pedido explícito; MEI/CLT/Outros
  ainda usam `valor_liquido`.
- **Decisão:** código para de ler/gravar `pj_tax_config`; nada é apagado.
- **Motivo:** reversível e seguro. Descartado: DROP agora.
- **Consequências:** tabela órfã no banco até uma limpeza futura.

## Riscos e trade-offs

- Lógica tributária duplicada em PL/pgSQL (`fn_editar_receita_em_massa`) não está
  versionada no repo → redefinir a função no Supabase e registrar o SQL final nesta
  spec ao implementar.
- Esquecer um ponto de cálculo (5 fluxos) → RNF05: apagar `calcular-receita-liquida.ts`
  faz o typecheck acusar todo consumidor restante.
- Entre a migração e o cadastro das contas de imposto, a sobra prevista fica
  superestimada (receita passa a ser o total, sem imposto descontado) → cadastrar as
  contas de imposto logo após a migração (passo 8 do plano).
- Mês de transição: receitas PJ do mês atual ainda não pagas passam a contar o total
  → o usuário deve ter a conta de imposto do mês cadastrada para a sobra ficar
  correta.

## Critérios de aceitação

- [ ] (RF01) O menu não tem Configuração tributária; `/configuracao-tributaria` e
  `GET /api/configuracao-tributaria` respondem 404.
- [ ] (RF02, RNF05) Não existe mais `calcular-receita-liquida.ts` nem imports de
  `pj-tax-config`; lint e typecheck passam.
- [ ] (RF03) Gerar projeção sem nenhuma vigência tributária não emite aviso nem pula
  a fonte PJ.
- [ ] (RF04) O formulário de fonte PJ (ME) fixa mostra só "Valor total da nota".
- [ ] (RF05) Fonte PJ fixa de R$ 15.000 gera receitas futuras com valor R$ 15.000 e
  sem valor líquido; fonte PJ variável usa a média dos 3 últimos recebimentos.
- [ ] (RF06) Confirmar recebimento PJ de R$ 14.800 grava R$ 14.800, sem recálculo.
- [ ] (RF07) Edição em massa PJ para R$ 16.000 grava R$ 16.000 nas receitas
  elegíveis, sem erro de vigência.
- [ ] (RF08) No Simulador, `informar_renda` PJ de R$ 20.000 entra como R$ 20.000 de
  receita no mês.
- [ ] (RF09) Um mês passado com receita confirmada mantém exatamente a mesma sobra
  no dashboard antes e depois da migração.
- [ ] (RF10) Após a migração, receitas PJ não pagas não têm valor líquido e as
  confirmadas mantêm o valor líquido original.
- [ ] (RF11) Categoria de despesa aceita subtipo "Impostos".
- [ ] (RF12) Conta variável "DAS" nova com valor estimado R$ 1.450 aparece na
  projeção dos meses futuros com R$ 1.450.
- [ ] (RF13) Após confirmar DAS de R$ 1.380, a próxima projeção usa a média das
  confirmadas, não o estimado.
- [ ] (RF14) Conta variável sem histórico e sem estimado continua pulada com aviso.
- [ ] (RF15) Valor estimado não aparece para conta fixa e rejeita zero/negativo.
- [ ] (RF16) No Simulador, a conta DAS sem histórico entra com R$ 1.450.
- [ ] Fontes MEI/CLT/Outros continuam funcionando como antes (cadastro, projeção e
  confirmação com valor líquido manual).

## Plano de implementação

1. Aplicar DDL (`valor_estimado`, CHECK com "impostos") e a migração de RF10 no
   Supabase.
2. Contas recorrentes: schema, form, actions, queries e `fn_upsert_recurring_rule`
   com `valor_estimado`.
3. Materialização: ramo PJ sem imposto; ramo de conta variável com estimado.
4. Confirmar pagamento, edição em massa (redefinir RPC) e Gerar projeção sem imposto.
5. Simulador sem imposto e com estimado.
6. Fontes de renda: rótulo "Valor total da nota" (form, tabela, arquivo).
7. Apagar configuração tributária (arquivos, menu) e `detalhamento`.
8. Cadastrar a categoria "Impostos" e as contas recorrentes de imposto (ação do
   usuário) e validar os critérios; lint + typecheck.

## Skills relacionadas

- `.agents/skills/projecao-financeira/` — regras de materialização que mudam (fim do
  RF04, estimado em variáveis); precisa ser atualizada.
- `.agents/skills/database/` — DDL manual, CHECK, redefinição de RPCs.
- `.agents/skills/arquitetura/` — remoção de camadas (page/API/action/query) do
  módulo.
- `.agents/skills/seguranca/` — zod no novo campo; RLS inalterada.
- `.agents/skills/tecnologias/forms/` — campo condicional `valor_estimado`.
- `.agents/skills/tecnologias/supabase/` — chamadas de RPC.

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
