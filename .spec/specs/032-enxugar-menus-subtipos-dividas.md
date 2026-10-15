# Spec 032 — Enxugar menus, subtipos de categoria e edição de parcelas de dívidas

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia.

| Campo | Valor |
|-------|-------|
| ID | 032 |
| Slug | `enxugar-menus-subtipos-dividas` |
| Status | Concluída |
| Criada em | 2026-10-14 |
| Atualizada em | 2026-10-14 |
| Responsável | Usuário (dono do produto) |

Origem: GitHub Project "Guardadinho" — issues #1 (Refatorar menus e opções
disponíveis), #5 (Refatorar categorias) e #6 (Refatorar dívidas).

## Objetivo

Deixar o Guardadinho focado no que o usuário realmente usa: menu com apenas os
módulos essenciais (features restantes desligáveis via `.env`, sem apagar código),
categorias classificadas por **subtipo fixo** (base para análises futuras e para o
dashboard da spec 033) e dívidas que refletem a realidade mesmo quando parte das
parcelas foi paga antes/fora do app.

## Contexto

- O menu lateral (`src/components/layout/sidebar.tsx`, array `NAV_ITEMS`) tem 12
  itens; vários (Dia a dia, Compras, Simulador, Auditoria) não são usados no dia a
  dia. Não existe nenhum mecanismo de feature flag — as únicas env vars são as do
  Supabase. O `src/proxy.ts` (ADR-006 do PRD) só trata autenticação.
- `categories.tipo` só distingue `receita` \| `despesa` (PRD → Modelo de dados). Não
  há subtipo, grupo ou tag. O usuário quer separar em subtipos estáticos para
  análises futuras e para os módulos/visões que agrupam por natureza do gasto.
- `dividas` guarda só o total (`quantidade_parcelas`); "parcelas pagas" é sempre
  contado a partir de `transactions` com `divida_id` e `pago = true` (ADR-037).
  Cadastrar uma dívida já em andamento (ex.: 5 parcelas pagas antes de usar o app)
  é impossível sem inventar transações passadas. O campo `quantidade_parcelas` já é
  editável no form, mas nada recalcula as transações futuras já materializadas
  (spec 013 só propaga `valor_parcela`).
- A "Estratégia de pagamento" de dívidas (spec 030, ADR-107 do PRD) não é usada e
  deve ser removida.

## Escopo

**Dentro do escopo**
- Menu principal reduzido a: Dashboard, Transações, Categorias, Contas Recorrentes,
  Fontes de Renda, Dívidas; grupo secundário com Configuração tributária e Arquivo;
  Conta e Sair permanecem no rodapé.
- Renomear o rótulo de menu "Regras recorrentes" para "Contas Recorrentes" (rota
  `/regras` inalterada).
- Feature flags por variável de ambiente para Dia a dia, Compras, Simulador e
  Auditoria: desligada ⇒ fora do menu, página 404 e API 404.
- Subtipo obrigatório em `categories`, lista fixa por tipo, com migração das
  categorias existentes para "Outros".
- Exibição/edição do subtipo na tela de Categorias e no `CategoriaFormDialog`.
- Exibição do subtipo da categoria no formulário de dívida.
- Ajuste de "parcelas pagas fora do app" na dívida; edição de pagas/total no
  formato `pagas/total` com recálculo atômico das parcelas futuras não pagas.
- Remoção da página `/dividas/estrategia` e de tudo que só ela usa.

**Fora do escopo**
- Apagar código de Dia a dia, Compras, Simulador ou Auditoria (só desligar).
- Interromper a gravação de auditoria (PRD RF09 continua valendo; só a tela é ocultada).
- Subtipos customizáveis pelo usuário (CRUD de subtipos) — lista é fixa no código.
- Campo de subtipo próprio na dívida (o subtipo vem da categoria).
- Filtrar o seletor de categoria da dívida por subtipo "Dívida".
- Criar transações passadas para representar parcelas pagas fora do app.
- Juros, renegociação ou alteração de `valor_parcela` pelo fluxo de parcelas
  (continua no fluxo de edição atual / quitação antecipada — spec 023).
- Refatoração do dashboard (spec 033), módulos Casa (#3) e Investimentos (#4).
- Remover a "estratégia" da quitação antecipada (`manter_valor_parcela` /
  `manter_quantidade_parcelas`, spec 023) — é outra coisa e permanece.

## Histórias de usuário

- **HU01** — Como usuário, quero ver no menu só os módulos que uso, para navegar sem
  ruído.
- **HU02** — Como usuário, quero ligar/desligar módulos secundários pelo `.env` sem
  apagar código, para reativá-los no futuro sem retrabalho.
- **HU03** — Como usuário, quero classificar cada categoria em um subtipo fixo
  (ex.: Despesa → Casa, Receita → Pagamento), para agrupar gastos/receitas por
  natureza em análises futuras.
- **HU04** — Como usuário, quero ver o subtipo da categoria ao cadastrar uma dívida,
  para saber a natureza da dívida (ex.: Casa, Saúde).
- **HU05** — Como usuário, quero editar a dívida de "1/7" para "6/12", para registrar
  parcelas pagas antes/fora do app e renegociações de prazo sem inventar transações.
- **HU06** — Como usuário, quero que a estratégia de pagamento de dívidas suma, para
  não manter uma tela que não uso.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário autenticado | Navega pelo menu, classifica categorias, edita parcelas de dívidas |
| Operador do deploy (o próprio usuário) | Define as variáveis `NEXT_PUBLIC_FEATURE_*` no `.env.local` / Vercel |

## Requisitos Funcionais (EARS)

### Menus e feature flags

- **RF01** (HU01) — O sistema DEVE exibir no menu principal, nesta ordem: Dashboard,
  Transações, Categorias, Contas Recorrentes, Fontes de Renda, Dívidas; e, em um
  grupo secundário abaixo deles, Configuração tributária e Arquivo. Conta e Sair
  DEVEM permanecer no rodapé do menu. _(ubíquo)_
- **RF02** (HU02) — O sistema DEVE tratar cada uma das features Dia a dia, Compras,
  Simulador e Auditoria como **desligada** a menos que a variável de ambiente
  correspondente esteja com o valor exato `true`. _(ubíquo)_
- **RF03** (HU02) — ONDE uma feature estiver ligada, o sistema DEVE exibir seu item
  no grupo secundário do menu e permitir acesso à página e às APIs dela como hoje.
  _(opcional)_
- **RF04** (HU02) — SE o usuário acessar por URL direta uma página (incluindo
  sub-rotas, ex.: `/simulador/[id]`) de feature desligada, ENTÃO o sistema DEVE
  responder com a página 404 padrão. _(indesejado)_
- **RF05** (HU02) — SE uma requisição chegar a um endpoint de API de feature
  desligada, ENTÃO o sistema DEVE responder `404` sem executar a lógica do
  endpoint. _(indesejado)_
- **RF06** (HU02) — ENQUANTO a feature Auditoria estiver desligada, o sistema DEVE
  continuar registrando auditoria das alterações (PRD RF09). _(estado)_

### Subtipos de categoria

- **RF07** (HU03) — O sistema DEVE exigir um subtipo em toda categoria, restrito à
  lista fixa do seu tipo: Despesa → Casa, Dívida, Saúde, Alimentação, Transporte,
  Lazer, Assinaturas, Educação, Outros; Receita → Pagamento, Extra, Rendimentos,
  Outros. _(ubíquo)_
- **RF08** (HU03) — SE o subtipo enviado não pertencer à lista do tipo da categoria,
  ENTÃO o sistema DEVE recusar a criação/edição com mensagem de validação em
  português no campo subtipo. _(indesejado)_
- **RF09** (HU03) — QUANDO o usuário trocar o tipo da categoria no formulário, o
  sistema DEVE limpar o subtipo selecionado e oferecer apenas os subtipos do novo
  tipo. _(evento)_
- **RF10** (HU03) — O sistema DEVE exibir o subtipo de cada categoria na tela de
  Categorias. _(ubíquo)_
- **RF11** (HU03) — QUANDO a migração desta spec for aplicada, o sistema DEVE
  atribuir o subtipo "Outros" a todas as categorias existentes. _(evento)_
- **RF12** (HU03) — QUANDO o usuário criar uma categoria pelo atalho "Nova categoria"
  do seletor (spec 026), o sistema DEVE exigir o subtipo da mesma forma que na tela
  de Categorias. _(evento)_

### Dívidas

- **RF13** (HU04) — QUANDO o usuário selecionar uma categoria no formulário de
  dívida, o sistema DEVE exibir o subtipo dessa categoria junto à seleção. _(evento)_
- **RF14** (HU05) — O sistema DEVE calcular as parcelas pagas de uma dívida como
  (transações da dívida com `pago = true`) + (ajuste de parcelas pagas fora do
  app). _(ubíquo)_
- **RF15** (HU05) — O sistema DEVE permitir ao usuário editar, em uma dívida ativa, o
  número de parcelas pagas e o total de parcelas. _(ubíquo)_
- **RF16** (HU05) — SE o número de parcelas pagas informado for menor que o número
  de transações confirmadas (`pago = true`) da dívida, ENTÃO o sistema DEVE recusar
  a edição com a mensagem "Há N parcelas confirmadas em Transações. Para reduzir,
  desconfirme a transação." _(indesejado)_
- **RF17** (HU05) — SE o número de parcelas pagas informado for maior que o total de
  parcelas, ENTÃO o sistema DEVE recusar a edição com mensagem de validação.
  _(indesejado)_
- **RF18** (HU05) — SE a dívida estiver inativa ou quitada, ENTÃO o sistema DEVE
  recusar a edição de parcelas. _(indesejado)_
- **RF19** (HU05) — QUANDO a edição de parcelas for salva, o sistema DEVE, de forma
  atômica (tudo ou nada): (a) atualizar o ajuste e o total; (b) remover as
  transações da dívida com `pago = false` e `origem = gerado`; (c) gerar as
  parcelas restantes (total − pagas), uma por mês, a partir do mês atual se ainda
  não houver parcela confirmada da dívida no mês atual, ou do mês seguinte caso
  contrário, limitadas ao horizonte já materializado (ADR-058). _(evento)_
- **RF20** (HU05) — QUANDO parcelas pagas = total após a edição, o sistema DEVE
  considerar a dívida quitada, sem parcelas futuras, e ela DEVE deixar a tela de
  Dívidas e aparecer no Arquivo (spec 028). _(evento)_
- **RF21** (HU05) — O sistema DEVE recalcular a previsão de quitação da dívida a
  partir do mês da primeira parcela restante + (parcelas restantes − 1). _(ubíquo)_
- **RF22** (HU05) — SE a gravação atômica falhar, ENTÃO o sistema DEVE manter a
  dívida e suas transações exatamente como estavam e exibir toast "Não foi possível
  salvar a dívida. Tente novamente." _(indesejado)_

### Remoção da estratégia de pagamento

- **RF23** (HU06) — O sistema NÃO DEVE mais oferecer a página "Estratégia de
  pagamento" nem o botão que leva a ela na tela de Dívidas; a rota
  `/dividas/estrategia` DEVE responder 404. _(ubíquo)_

## Requisitos Não-Funcionais

- **RNF01** — Herda as restrições do PRD (→ Restrições): sem alvo numérico de
  performance, free tier Supabase/Vercel, timezone `America/Sao_Paulo`.
- **RNF02** — Toda validação de entrada (subtipo, parcelas) DEVE usar zod
  compartilhado form ↔ Route Handler (PRD RNF02); o banco DEVE reforçar o subtipo
  com CHECK.
- **RNF03** — A edição de parcelas DEVE ser atômica via função RPC no Postgres
  (mesmo padrão do ADR-057/ADR-080); zero estados intermediários visíveis.
- **RNF04** — Bloqueio de feature desligada DEVE acontecer no servidor (proxy), não
  só pela ausência do link — nenhum dado de feature desligada pode ser lido via API.
- **RNF05** — RLS por `user_id` continua valendo para todas as tabelas tocadas; a RPC
  DEVE validar que a dívida pertence ao `auth.uid()`.
- **RNF06** — `.env.example` DEVE documentar as quatro variáveis
  `NEXT_PUBLIC_FEATURE_*` sem valor `true` (desligadas por padrão) — PRD RNF05.

## Design técnico

### Feature flags

- Um módulo único em `src/lib/` declara as features desligáveis, cada uma com: nome
  da variável, item de menu (rótulo, ícone, rota) e os prefixos de rota de página e
  de API que ela possui. É a fonte de verdade consumida pelo sidebar e pelo proxy.
- Variáveis `NEXT_PUBLIC_*` (lidas no build) porque o sidebar é client component;
  alterar uma flag exige novo build/deploy — aceitável (ver ADR-001).
- Mapa de prefixos:

  | Feature | Variável | Páginas | APIs |
  |---------|----------|---------|------|
  | Dia a dia | `NEXT_PUBLIC_FEATURE_DIA_A_DIA` | `/dia-a-dia` | `/api/dashboard/dia-a-dia` |
  | Compras | `NEXT_PUBLIC_FEATURE_COMPRAS` | `/compras` | `/api/compras` |
  | Simulador | `NEXT_PUBLIC_FEATURE_SIMULADOR` | `/simulador` | `/api/simulador` |
  | Auditoria | `NEXT_PUBLIC_FEATURE_AUDITORIA` | `/auditoria` | — (página lê direto) |

- `src/proxy.ts`: após a checagem de autenticação, se o path casar com um prefixo de
  feature desligada → página: reescreve para a rota 404; API: responde `404` JSON.
- `sidebar.tsx`: `NAV_ITEMS` dividido em principal (fixo) e secundário (Configuração
  tributária, Arquivo + features ligadas).

### Subtipos

- Nova coluna `categories.subtipo text not null` + CHECK de coerência com `tipo`.
- Lista fixa definida uma vez no código (valores internos snake_case sem acento,
  rótulos pt-BR para UI) e reutilizada pelo zod e pelos componentes.
- `CategoriaFormDialog` ganha um select de subtipo dependente do tipo; a página de
  Categorias exibe o subtipo (ex.: badge) em cada linha.

### Dívidas

- Nova coluna `dividas.parcelas_pagas_ajuste int not null default 0 check (>= 0)`.
- `listarDividasComStatus` (`src/lib/queries/dividas.ts`) passa a somar o ajuste às
  confirmadas; `parcelas_restantes`, `valor_restante`, `quitada` e
  `data_quitacao_projetada` derivam disso (RF14, RF21).
- Edição de parcelas: no `divida-form-dialog.tsx`, ao editar, o campo de total vira
  o par "parcelas pagas / total". O Route Handler `PATCH /api/dividas/[id]` valida e
  chama uma nova RPC `fn_editar_parcelas_divida`; a RPC faz RF16–RF20 numa
  transação. `ajuste = pagas_informadas − confirmadas`.
- Para manter o motor de materialização (`materializar-projecao.ts` e
  `fn_upsert_divida`) coerente com o novo cronograma, a RPC regrava `data_inicio`
  como o mês da primeira parcela restante − pagas (preservando `dia_vencimento`),
  de modo que a janela `data_inicio … data_inicio + quantidade_parcelas` continue
  representando o cronograma completo. Ao implementar, revisar `dividaValidaNoMes`
  para que meses já cobertos por pagas (confirmadas + ajuste) não sejam
  re-materializados.

### Remoção da estratégia

- Apagar `src/app/(dashboard)/dividas/estrategia/page.tsx` e
  `src/lib/estrategia-dividas.ts`; remover o botão e imports órfãos de
  `src/app/(dashboard)/dividas/page.tsx` (L44-56, ícone `Route`). Nenhuma tabela,
  RPC ou API associada.

### Contratos (API / dados)

DDL (aplicada manualmente no Supabase, conforme skill `database`):

```sql
alter table categories add column subtipo text;
update categories set subtipo = 'outros';
alter table categories alter column subtipo set not null;
alter table categories add constraint categories_subtipo_check check (
  (tipo = 'despesa' and subtipo in ('casa','divida','saude','alimentacao',
     'transporte','lazer','assinaturas','educacao','outros'))
  or (tipo = 'receita' and subtipo in ('pagamento','extra','rendimentos','outros'))
);

alter table dividas add column parcelas_pagas_ajuste int not null default 0
  check (parcelas_pagas_ajuste >= 0);
```

RPC `fn_editar_parcelas_divida` (ADR-006 — SQL final, aplicado manualmente no
Supabase; as RPCs não são versionadas no repo):

```sql
create or replace function fn_editar_parcelas_divida(
  p_id uuid,
  p_categoria_id uuid,
  p_nome text,
  p_valor_parcela numeric,
  p_dia_vencimento int,
  p_ativo boolean,
  p_parcelas_pagas int,
  p_quantidade_parcelas int
) returns dividas
language plpgsql
security invoker
as $$
declare
  v_divida dividas;
  v_confirmadas int;
  v_mes_atual date := date_trunc('month', now() at time zone 'America/Sao_Paulo')::date;
  v_primeiro_restante date;
  v_mes_inicio date;
  v_horizonte date;
  v_mes date;
begin
  select * into v_divida
    from dividas
   where id = p_id and user_id = auth.uid()
   for update;
  if not found then
    raise exception 'Dívida não encontrada' using errcode = 'P0002';
  end if;

  select count(*) into v_confirmadas
    from transactions
   where divida_id = p_id and pago = true;

  -- RF18: só dívidas ativas e em aberto
  if not v_divida.ativo
     or v_confirmadas + v_divida.parcelas_pagas_ajuste >= v_divida.quantidade_parcelas then
    raise exception 'Só é possível editar parcelas de dívidas ativas e em aberto.'
      using errcode = '22023';
  end if;

  -- RF16
  if p_parcelas_pagas < v_confirmadas then
    raise exception 'Há % parcelas confirmadas em Transações. Para reduzir, desconfirme a transação.',
      v_confirmadas using errcode = '22023';
  end if;

  -- RF17
  if p_quantidade_parcelas < 1 or p_parcelas_pagas > p_quantidade_parcelas then
    raise exception 'Parcelas pagas não pode ser maior que o total de parcelas.'
      using errcode = '22023';
  end if;

  -- Horizonte já materializado (ADR-058), lido antes de apagar as parcelas.
  select to_date(max(mes_referencia) || '-01', 'YYYY-MM-DD') into v_horizonte
    from transactions
   where origem = 'gerado' and user_id = auth.uid();

  -- RF19(b): remove as parcelas futuras não pagas
  delete from transactions
   where divida_id = p_id and pago = false and origem = 'gerado';

  -- RF19(c): restantes começam no mês atual, ou no seguinte se o atual já tem parcela confirmada
  if exists (
    select 1 from transactions
     where divida_id = p_id and pago = true
       and mes_referencia = to_char(v_mes_atual, 'YYYY-MM')
  ) then
    v_primeiro_restante := (v_mes_atual + interval '1 month')::date;
  else
    v_primeiro_restante := v_mes_atual;
  end if;

  -- data_inicio regravada para a janela data_inicio..+quantidade_parcelas
  -- continuar representando o cronograma completo (RF21).
  v_mes_inicio := (v_primeiro_restante - make_interval(months => p_parcelas_pagas))::date;

  update dividas set
    categoria_id = p_categoria_id,
    nome = p_nome,
    valor_parcela = p_valor_parcela,
    dia_vencimento = p_dia_vencimento,
    ativo = p_ativo,
    quantidade_parcelas = p_quantidade_parcelas,
    parcelas_pagas_ajuste = p_parcelas_pagas - v_confirmadas,
    data_inicio = v_mes_inicio + (least(p_dia_vencimento,
      extract(day from (v_mes_inicio + interval '1 month' - interval '1 day'))::int) - 1)
   where id = p_id
  returning * into v_divida;

  -- RF19(c)/RF20: gera as restantes até o horizonte (nenhuma se quitada ou inativa)
  if p_ativo and v_horizonte is not null then
    for i in 0 .. (p_quantidade_parcelas - p_parcelas_pagas - 1) loop
      v_mes := (v_primeiro_restante + make_interval(months => i))::date;
      exit when v_mes > v_horizonte;

      insert into transactions (
        user_id, categoria_id, divida_id, data, mes_referencia,
        valor, tipo, pago, origem
      ) values (
        auth.uid(), p_categoria_id, p_id,
        v_mes + (least(p_dia_vencimento,
          extract(day from (v_mes + interval '1 month' - interval '1 day'))::int) - 1),
        to_char(v_mes, 'YYYY-MM'),
        p_valor_parcela, 'despesa', false, 'gerado'
      );
    end loop;
  end if;

  return v_divida;
end;
$$;
```

`POST /api/categorias` · `PATCH /api/categorias/[id]`:

```json
{ "nome": "Aluguel", "tipo": "despesa", "subtipo": "casa" }
```

`PATCH /api/dividas/[id]` (edição de parcelas):

```json
{ "parcelas_pagas": 6, "quantidade_parcelas": 12 }
```

Respostas de erro: `422` validação (RF08, RF17), `409` regra de negócio (RF16,
RF18) com mensagem pt-BR no corpo.

`GET /api/dividas` — `DividaComStatus` ganha `parcelas_pagas_ajuste`;
`parcelas_pagas` passa a incluir o ajuste.

### Integrações externas

Nenhuma.

## Dependências

- Spec 002/026 (categorias, `CategoriaFormDialog`, `CategoriaSelect`).
- Spec 009/013/023 (dívidas, materialização, RPC `fn_upsert_divida`, quitação
  antecipada).
- Spec 028 (Arquivo — destino de dívidas quitadas).
- Spec 030 (removida por esta spec).
- ADR-006 do PRD (`src/proxy.ts`).
- **Spec 033 depende desta** (usa subtipos e `parcelas_pagas_ajuste`).

## Decisões técnicas (ADRs)

### ADR-001 — Feature flags por env var `NEXT_PUBLIC_FEATURE_*`, bloqueadas no proxy (atende: RF02–RF05)
- **Contexto:** o usuário quer esconder features sem apagar código; esconder só o
  link deixaria páginas/APIs acessíveis por URL.
- **Decisão:** uma variável por feature, ligada só com `true`; registro central de
  features consumido pelo sidebar e pelo `src/proxy.ts`, que responde 404 para
  páginas e APIs de features desligadas.
- **Motivo:** explícito e legível no `.env`; bloqueio server-side num único ponto.
  Descartadas: lista única em uma variável (mais propensa a erro de digitação);
  `notFound()` em cada página (espalhado e não cobre APIs); tabela de config no
  banco (complexidade sem requisito — flag é decisão de deploy, não do usuário).
- **Consequências:** mudar flag exige rebuild/redeploy; valor fica embutido no
  bundle client (não é segredo).

### ADR-002 — Subtipo como coluna de texto com CHECK e lista fixa no código (atende: RF07, RF08)
- **Contexto:** subtipos são estáticos e servem para agrupamento/análise.
- **Decisão:** coluna `categories.subtipo` com CHECK por tipo; lista única no código
  reaproveitada por zod e UI.
- **Motivo:** lista fixa não justifica tabela nem CRUD. Descartadas: tabela
  `subtipos` (sem requisito de customização); enum Postgres (alterar valores é mais
  trabalhoso que alterar um CHECK); tags livres (quebram análise consistente).
- **Consequências:** novo subtipo exige alteração de código + CHECK.

### ADR-003 — Categorias existentes migradas para "Outros" (atende: RF11)
- **Contexto:** subtipo obrigatório e categorias legadas sem valor.
- **Decisão:** todas recebem `outros`; usuário reclassifica editando.
- **Motivo:** mantém NOT NULL desde o início. Descartadas: coluna nullable com
  "sem subtipo" (estado extra em toda a UI e análises); inferência por nome
  (frágil e silenciosa).
- **Consequências:** até a reclassificação, agrupamentos por subtipo concentram
  tudo em "Outros".

### ADR-004 — Subtipo da dívida derivado da categoria (atende: RF13)
- **Contexto:** issue pede que dívida "peça subtipo"; dívida já exige categoria e a
  categoria passa a ter subtipo obrigatório.
- **Decisão:** sem coluna nova em `dividas`; o form exibe o subtipo da categoria.
- **Motivo:** evita duas fontes de verdade divergentes. Descartadas: subtipo próprio
  na dívida; filtrar o seletor para subtipo "Dívida".
- **Consequências:** para mudar o subtipo de uma dívida, troca-se a categoria (ou o
  subtipo da categoria).

### ADR-005 — `parcelas_pagas_ajuste` reverte parcialmente o ADR-037 (atende: RF14–RF17)
- **Contexto:** ADR-037 deriva pagas só de transações confirmadas; dívidas já em
  andamento ou renegociadas não têm como ser representadas.
- **Decisão:** pagas = confirmadas + ajuste persistido; o ajuste não gera
  transações.
- **Motivo:** não inventa pagamentos em meses passados (preserva histórico e saldo
  real). Descartada: criar transações pagas retroativas (distorce histórico e o
  dashboard da spec 033).
- **Consequências:** o montante quitado de uma dívida passa a incluir valores que
  não existem em `transactions`; pagas nunca pode ficar abaixo das confirmadas.

### ADR-006 — RPC dedicada `fn_editar_parcelas_divida` para recálculo atômico (atende: RF19, RF22)
- **Contexto:** a edição precisa atualizar a dívida e apagar/gerar transações
  juntas; supabase-js não oferece transação multi-statement.
- **Decisão:** nova função PL/pgSQL, mesmo padrão de ADR-057/ADR-080.
- **Motivo:** atomicidade real. Descartadas: estender `fn_upsert_divida` (mistura
  responsabilidades e mudaria o comportamento de criação); operações sequenciais no
  Route Handler (estado parcial em caso de falha); não recalcular (deixaria
  transações incoerentes com o novo total).
- **Consequências:** mais uma função não versionada no repo — registrar o corpo na
  própria spec/ADR ao implementar.

### ADR-007 — Remoção completa da estratégia de pagamento, revertendo ADR-107 do PRD (atende: RF23)
- **Contexto:** feature sem uso.
- **Decisão:** apagar página e lib; sem flag.
- **Motivo:** código isolado, sem tabela/API; manter atrás de flag não tem valor.
  Descartado: colocá-la sob feature flag (o usuário pediu explicitamente remoção).
- **Consequências:** spec 030 passa a ser histórica.

## Riscos e trade-offs

- `data_inicio` regravado pela RPC pode confundir leituras que assumem a data
  original → documentar no PRD (modelo de dados) via `sdd-exec` e revisar todos os
  consumidores de `data_inicio` (`materializar-projecao.ts`, `fn_upsert_divida`,
  `calcularPlanoQuitacaoAntecipada`, Simulador).
- CHECK de subtipo em produção pode falhar se existir CHECK antigo desconhecido em
  `categories.tipo` → verificar constraints no Supabase antes de aplicar a DDL.
- Flags `NEXT_PUBLIC_*` são lidas em build → documentar no `.env.example` que exigem
  redeploy.
- Funções RPC não versionadas no repo → incluir o SQL final da RPC na spec ao
  implementar.

## Critérios de aceitação

- [ ] (RF01) O menu mostra exatamente Dashboard, Transações, Categorias, Contas
  Recorrentes, Fontes de Renda, Dívidas; abaixo, Configuração tributária e Arquivo;
  no rodapé, Conta e Sair.
- [ ] (RF02, RF03) Com `.env` sem nenhuma `NEXT_PUBLIC_FEATURE_*`, Dia a dia,
  Compras, Simulador e Auditoria não aparecem no menu; com
  `NEXT_PUBLIC_FEATURE_SIMULADOR=true`, só o Simulador aparece no grupo secundário e
  funciona como antes.
- [ ] (RF04) Com Simulador desligado, abrir `/simulador` e `/simulador/qualquer-id`
  mostra a página 404.
- [ ] (RF05) Com Compras desligada, `POST /api/compras/simular` responde 404.
- [ ] (RF06) Com Auditoria desligada, editar uma regra recorrente continua gerando
  registro de auditoria (visível ao religar a flag).
- [ ] (RF07, RF09) No formulário de categoria, tipo Despesa oferece só os 9 subtipos
  de despesa; trocar para Receita limpa o subtipo e oferece só os 4 de receita;
  salvar sem subtipo é bloqueado.
- [ ] (RF08) `POST /api/categorias` com `{tipo:"receita", subtipo:"casa"}` responde
  422 com mensagem em português.
- [ ] (RF10, RF11) Após a migração, todas as categorias antigas aparecem com subtipo
  "Outros" na tela de Categorias.
- [ ] (RF12) "Nova categoria" a partir do seletor de uma dívida exige subtipo.
- [ ] (RF13) Ao escolher a categoria "Sofá" (subtipo Casa) em uma dívida, o form
  mostra "Casa".
- [ ] (RF14, RF15, RF19) Dívida 1/7 (1 confirmada) editada para 6/12: a lista mostra
  6/12, existem exatamente 6 parcelas futuras não pagas a partir do próximo
  vencimento em aberto, e nenhuma transação foi criada em meses passados.
- [ ] (RF16) Dívida com 3 parcelas confirmadas: tentar salvar 2/10 é recusado com a
  mensagem de RF16.
- [ ] (RF17) Tentar salvar 13/12 é recusado.
- [ ] (RF18) Dívida inativa não permite editar parcelas.
- [ ] (RF20) Editar para 12/12 remove as parcelas futuras não pagas e a dívida passa
  a aparecer no Arquivo como quitada.
- [ ] (RF21) Previsão de quitação de 6/12 editada em out/2026 (sem parcela confirmada
  em out) é mar/2027.
- [ ] (RF22) Forçando erro na RPC, dívida e transações permanecem idênticas e o
  toast genérico aparece.
- [ ] (RF23) A tela de Dívidas não tem mais o botão de estratégia e
  `/dividas/estrategia` responde 404; a quitação antecipada continua funcionando
  com suas duas opções.
- [ ] `npm run lint` e `npm run typecheck` passam.

## Plano de implementação

1. Verificar constraints existentes em `categories` no Supabase; aplicar a DDL de
   `subtipo` e `parcelas_pagas_ajuste`.
2. Lista fixa de subtipos + zod (`categoria.schema.ts`) + actions/queries de
   categorias; `CategoriaFormDialog`, página de Categorias, `CategoriaSelect` (exibir
   subtipo).
3. Registro de features + `.env.example` + `src/proxy.ts` + `sidebar.tsx` (grupos e
   rótulo "Contas Recorrentes").
4. Criar a RPC `fn_editar_parcelas_divida`; schema zod da edição; `PATCH
   /api/dividas/[id]`; `listarDividasComStatus` com ajuste; revisar
   `materializar-projecao.ts`/`fn_upsert_divida` para respeitar pagas + ajuste.
5. `divida-form-dialog.tsx`: subtipo da categoria e par pagas/total na edição.
6. Remover estratégia de pagamento (página, lib, botão, imports).
7. Validar manualmente os critérios de aceitação; lint + typecheck.

## Skills relacionadas

- `.agents/skills/arquitetura/` — onde ficam registro de features, schemas e RPC
  callers; Route Handlers para mutations.
- `.agents/skills/convencoes/` — valores snake_case/pt-BR para subtipo, mensagens de
  erro.
- `.agents/skills/database/` — DDL manual, CHECKs, nova coluna e RPC.
- `.agents/skills/seguranca/` — RLS, validação zod, bloqueio server-side de features.
- `.agents/skills/projecao-financeira/` — recálculo de parcelas materializadas e
  horizonte (ADR-058).
- `.agents/skills/tecnologias/nextjs/` — `proxy.ts` do Next 16 e 404.
- `.agents/skills/tecnologias/forms/` — select dependente tipo → subtipo.
- `.agents/skills/tecnologias/supabase/` — chamada de RPC.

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
