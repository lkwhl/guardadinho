# Spec 003 — Cadastro de regras recorrentes, fontes de renda e configuração tributária

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia.

| Campo | Valor |
|-------|-------|
| ID | 003 |
| Slug | `regras-fontes-tributos` |
| Status | Concluída |
| Criada em | 2026-07-06 |
| Atualizada em | 2026-07-06 |
| Responsável | Usuário (dono do produto) |

## Objetivo

Dar ao usuário do Guardadinho os três cadastros que faltam para o modelo
financeiro estar completo: **regras recorrentes** (contas fixas e
variáveis), **fontes de renda PJ** (pró-labore, nota fiscal, outro) e
**configuração tributária** (percentuais de INSS e Simples Nacional
vigentes). Sem esses três cadastros, a projeção financeira (HU05/HU06, spec
futura) não tem dado nenhum para materializar — são pré-requisito direto de
HU01, HU02 e HU03 do PRD.

## Contexto

O projeto hoje tem autenticação (spec 001), sidebar de navegação e o
primeiro cadastro de domínio — categorias (spec 002) — funcionando de ponta
a ponta (Route Handler + Supabase + TanStack Query + react-hook-form/zod).
As três telas desta spec (`/regras`, `/fontes-renda`,
`/configuracao-tributaria`) existem hoje só como placeholder no App Router.

As 5 tabelas do modelo de dados (`categories`, `recurring_rules`,
`income_sources`, `pj_tax_config`, `transactions`) já foram criadas
manualmente no Supabase com RLS por `user_id` (confirmado na spec 002). Esta
spec não cria tabelas novas nem migrations — implementa o CRUD de
`recurring_rules`, `income_sources` e `pj_tax_config` sobre o schema já
existente, seguindo o mesmo padrão arquitetural já validado em categorias.

`transactions` (lançamento manual de transações) e a auditoria (RF09) ficam
fora desta spec — são features com forma diferente (transações depende de
`recurring_rules`/`income_sources` já existirem; auditoria é uma tela de
leitura de log, não um formulário) e serão tratadas em specs futuras.

## Escopo

**Dentro do escopo**
- CRUD de `recurring_rules`: criar, listar, editar e ativar/desativar
  regras recorrentes de despesa (fixas e variáveis).
- CRUD de `income_sources`: criar, listar, editar e ativar/desativar fontes
  de renda PJ, com valor fixo (ex.: pró-labore) ou variável (ex.: nota
  fiscal com valor diferente a cada mês) — ver ADR-004.
- Cadastro versionado de `pj_tax_config`: visualizar a vigência tributária
  atual, o histórico de vigências passadas, e registrar uma nova vigência
  (fechando a anterior).
- Listagem das três entidades via TanStack Table (ordenação de colunas).
- Componente de input monetário reutilizável (`CurrencyInput`), usado por
  `valor_fixo` e `valor_bruto` nesta spec e preparado para reuso pela futura
  spec de transações (campo `valor`).
- Validação de entrada via zod, compartilhada entre formulário e Route
  Handler, para as três entidades.

**Fora do escopo**
- Lançamento e edição de `transactions` reais (fica para spec futura de
  "Transações").
- Tela de auditoria (RF09 — log de quem/o quê/quando) — fica para spec
  futura; esta spec não grava nenhum registro de auditoria ainda.
- Materialização de projeção (RF02–RF06) — depende dos cadastros desta
  spec, mas o endpoint de projeção em si é feature separada (skill
  `projecao-financeira`).
- Exclusão definitiva de `recurring_rules`/`income_sources` — nesta spec
  existe apenas o toggle `ativo`/inativo, sem exclusão de linha.
- Cálculo automático de teto/piso de INSS — os percentuais continuam sendo
  informados manualmente (decisão já registrada no PRD, fora do escopo do
  produto).
- Edição ou correção retroativa de uma vigência de `pj_tax_config` já
  fechada — o histórico é somente leitura, nunca editável (RF05 do PRD).

## Histórias de usuário

- **HU01** — Como usuário, quero cadastrar minhas regras recorrentes de
  despesa (fixas e variáveis), para que o sistema saiba quais contas
  recorrentes considerar na projeção. _(PRD HU01)_
- **HU02** — Como usuário, quero cadastrar minhas fontes de renda PJ, para
  que o sistema calcule minha receita líquida projetada. _(PRD HU02)_
- **HU03** — Como usuário, quero configurar os percentuais tributários
  vigentes (INSS, Simples Nacional), para que o valor líquido das minhas
  receitas seja calculado corretamente por período, sem afetar meses
  passados quando o percentual mudar. _(PRD HU03)_
- **HU04** — Como usuário, quero pausar uma regra recorrente ou fonte de
  renda sem perder o cadastro, para deixar de gerar projeção para algo que
  parou temporariamente (ex: assinatura cancelada, contrato PJ suspenso)
  sem ter que recriar o cadastro depois.
- **HU05** — Como usuário, quero ver o histórico de vigências tributárias
  passadas, para conferir qual percentual valia em um mês anterior.
- **HU06** — Como usuário, quero corrigir um valor errado na vigência
  tributária atual (a mais recente) sem precisar criar uma vigência nova
  por cima, para não deixar um registro incorreto no histórico por causa
  de um erro de digitação.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário autenticado (único usuário da V1) | Cria, edita e ativa/desativa regras recorrentes e fontes de renda; registra novas vigências tributárias |

## Requisitos Funcionais (EARS)

- **RF01** (HU01) — O sistema DEVE permitir criar uma `recurring_rule` com
  `nome`, `categoria_id`, `tipo_valor` (`fixo` | `variavel`), `valor_fixo`
  (obrigatório somente quando `tipo_valor = fixo`), `dia_vencimento`,
  `frequencia` (`mensal` | `quinzenal` | `semanal` | `anual`),
  `data_inicio`, `data_fim` (opcional) e `ativo`. _(ubíquo)_
- **RF02** (HU01) — QUANDO o usuário salvar uma `recurring_rule` com
  `tipo_valor = variavel`, o sistema DEVE ignorar/ocultar o campo
  `valor_fixo`, sem exigi-lo. _(evento)_
- **RF03** (HU02) — O sistema DEVE permitir criar uma `income_source` com
  `nome`, `tipo` (`prolabore` | `nota_fiscal` | `outro`), `tipo_valor`
  (`fixo` | `variavel`), `valor_bruto` (obrigatório somente quando
  `tipo_valor = fixo`), `dia_recebimento` e `ativo`. _(ubíquo)_
- **RF04** (HU04) — QUANDO o usuário alternar o campo `ativo` de uma
  `recurring_rule` ou `income_source` diretamente na listagem, o sistema
  DEVE persistir a mudança sem exigir abertura do formulário de edição.
  _(evento)_
- **RF05** (HU01, HU02) — SE o usuário tentar salvar uma `recurring_rule`
  ou `income_source` com `nome` já usado por outro registro do mesmo
  usuário na mesma tabela, ENTÃO o sistema DEVE recusar a gravação e exibir
  uma mensagem tratável (toast) indicando o nome duplicado. _(indesejado)_
- **RF06** (HU01, HU02) — SE o usuário informar `dia_vencimento` ou
  `dia_recebimento` fora do intervalo 1–31, ENTÃO o sistema DEVE recusar o
  envio do formulário antes de chamar o Route Handler. _(indesejado)_
- **RF07** (HU03) — O sistema DEVE exibir a vigência de `pj_tax_config`
  atualmente vigente (`vigencia_fim IS NULL`) com `inss_percentual` e
  `simples_percentual`. _(ubíquo)_
- **RF08** (HU03) — QUANDO o usuário registrar uma nova vigência
  tributária e já existir uma vigência vigente, o sistema DEVE fechar a
  vigência atual (`vigencia_fim = hoje`) e criar a nova vigência a partir
  do dia seguinte (`vigencia_inicio = hoje + 1`), sem permitir que o
  usuário escolha a data manualmente. _(evento)_
- **RF09** (HU03) — QUANDO o usuário registrar a primeira vigência
  tributária e não existir nenhuma vigência anterior, o sistema DEVE
  permitir que o usuário escolha livremente a `vigencia_inicio`. _(evento)_
- **RF10** (HU05) — O sistema DEVE exibir, em modo somente leitura, todas
  as vigências de `pj_tax_config` com `vigencia_fim` preenchida (histórico
  passado), sem oferecer ação de editar ou excluir sobre elas. _(ubíquo)_
- **RF11** (HU03) — O sistema DEVE aceitar a entrada do percentual
  tributário no formulário como um número inteiro ou decimal representando
  a porcentagem (ex.: usuário digita `11`) e convertê-lo para a fração
  decimal armazenada no banco (`0.11`) antes de enviar ao Route Handler.
  _(ubíquo)_
- **RF12** (HU01, HU02) — SE uma operação de escrita em `recurring_rules`,
  `income_sources` ou `pj_tax_config` violar uma policy de RLS ou retornar
  erro do Postgres, ENTÃO o sistema DEVE exibir uma mensagem tratável
  (toast) sem expor detalhes internos do banco. _(indesejado — RF08 do
  PRD)_
- **RF13** (HU02) — QUANDO o usuário salvar uma `income_source` com
  `tipo_valor = variavel`, o sistema DEVE ignorar/ocultar o campo
  `valor_bruto`, sem exigi-lo. _(evento)_
- **RF14** (HU06) — O sistema DEVE permitir editar `inss_percentual`,
  `simples_percentual` e `valor_prolabore` da vigência atual
  (`vigencia_fim IS NULL`) sem alterar `vigencia_inicio` e sem criar uma
  nova vigência. _(ubíquo)_
- **RF15** (HU06) — QUANDO o usuário excluir a vigência atual, o sistema
  DEVE reabrir a vigência imediatamente anterior (`vigencia_fim = null`),
  se existir; SE não existir nenhuma vigência anterior, ENTÃO o sistema
  DEVE voltar ao estado sem nenhuma vigência configurada. _(evento)_

## Requisitos Não-Funcionais

- **RNF01** — Toda validação de entrada dos três formulários (regras,
  fontes de renda, configuração tributária) DEVE usar um schema zod
  compartilhado entre formulário e Route Handler, sem validação duplicada
  em outra camada (RNF02 do PRD).
- **RNF02** — Os três cadastros DEVEM ficar restritos ao `user_id` do
  usuário autenticado via RLS do Supabase, sem consulta que dependa de
  filtro manual por `user_id` na aplicação (RF01 do PRD).
- **RNF03** — O componente `CurrencyInput` DEVE formatar e converter
  valores monetários usando `Intl.NumberFormat('pt-BR', { style: 'currency',
  currency: 'BRL' })`, sem adicionar dependência de terceiros para
  mascaramento de moeda.

## Design técnico

Mesmo padrão arquitetural de `categorias` (spec 002), replicado três vezes
— uma trilha independente por entidade (`recurring_rules`, `income_sources`,
`pj_tax_config`), todas seguindo `arquitetura`/ADR-004 do PRD (organização
por tipo técnico, mutation via Route Handler, nunca Server Action):

- `lib/schemas/{regra,fonte-renda,pj-tax-config}.schema.ts` — schema zod de
  input e de leitura por entidade.
- `lib/queries/{regras,fontes-renda,pj-tax-config}.ts` — leitura via client
  Supabase server-side.
- `lib/actions/{regras,fontes-renda,pj-tax-config}.ts` — mutations
  (criar/atualizar/toggle ativo para as duas primeiras; criar-nova-vigência
  para a terceira), com classe de erro de domínio própria por entidade
  (padrão `CategoriaError`), mapeando `23505` (nome duplicado) para 409 e
  demais erros para mensagem genérica.
- `app/api/regras/route.ts` + `[id]/route.ts`, `app/api/fontes-renda/...`,
  `app/api/configuracao-tributaria/...` — Route Handlers REST (GET/POST/
  PATCH), espelhando `app/api/categorias/`.
- `hooks/use-{regras,fontes-renda,pj-tax-config}.ts` — TanStack Query
  (`useQuery` de listagem, `useMutation` de criar/atualizar/toggle,
  invalidando a query key da entidade).
- `components/{regras,fontes-renda,configuracao-tributaria}/` — tabela
  (TanStack Table) + dialog de formulário (react-hook-form + zodResolver),
  espelhando `CategoriaFormDialog`.
- `components/ui/currency-input.tsx` — novo componente de input controlado,
  usado pelos formulários de regras e fontes de renda.

`pj_tax_config` diverge do padrão CRUD-simples: não há `PATCH` de edição
sobre uma vigência existente — só `POST` de "nova vigência", que decide no
backend (não no client) se fecha a vigência atual ou se é a primeira
(RF08/RF09), para não depender de o client saber o estado do banco antes de
decidir a data.

### Contratos (API / dados)

**`GET /api/regras`** → `RecurringRule[]`
**`POST /api/regras`** → body `{ nome, categoria_id, tipo_valor, valor_fixo?, dia_vencimento, frequencia, data_inicio, data_fim?, ativo }` → `201 RecurringRule`
**`PATCH /api/regras/[id]`** → mesmo shape do POST (inclui `ativo`, usado também pelo toggle rápido da tabela) → `200 RecurringRule`

**`GET /api/fontes-renda`** → `IncomeSource[]`
**`POST /api/fontes-renda`** → body `{ nome, tipo, tipo_valor, valor_bruto?, dia_recebimento, ativo }` (`valor_bruto` obrigatório só quando `tipo_valor = fixo`, ver RF13) → `201 IncomeSource`
**`PATCH /api/fontes-renda/[id]`** → mesmo shape do POST → `200 IncomeSource`

**`GET /api/configuracao-tributaria`** → `{ atual: PjTaxConfig | null, historico: PjTaxConfig[] }`
**`POST /api/configuracao-tributaria`** → body `{ inss_percentual, simples_percentual, valor_prolabore }` (percentual já convertido para decimal pelo client, ver RF11) → `201 PjTaxConfig`; o backend decide `vigencia_inicio` conforme RF08/RF09 — o client nunca envia essa data.
**`PATCH /api/configuracao-tributaria`** → mesmo body do POST → `200 PjTaxConfig`; corrige a vigência atual (`vigencia_fim IS NULL`) sem alterar `vigencia_inicio` (RF14). Sem `[id]` na rota — opera sempre sobre "a vigência atual" do usuário, que é única por definição.
**`DELETE /api/configuracao-tributaria`** → sem body → `200 { atual: PjTaxConfig | null }`; exclui a vigência atual e reabre a anterior, se existir (RF15).

Modelo de dados: `recurring_rules` e `pj_tax_config` seguem exatamente o
PRD (`.spec/prd.md` → Modelo de dados), sem alteração de coluna. `income_sources`
ganha uma coluna nesta spec — `tipo_valor` (`fixo` | `variavel`), mesma
semântica de `recurring_rules.tipo_valor` — e `valor_bruto` passa a ser
nullable, obrigatório somente quando `tipo_valor = fixo` (ver ADR-004). Essa
alteração precisa ser aplicada manualmente no Supabase (ver Riscos), já que
não há migration automatizada nesta fase.

### Integrações externas

Nenhuma além do Supabase (Postgres + Auth + RLS) já usado pelo restante do
projeto — sem serviço de terceiros novo.

## Dependências

- Spec 002 (sidebar-categorias) — reutiliza o padrão arquitetural, os
  componentes de UI (`Dialog`, `Select`, `Input`) e o cliente Supabase já
  configurados.
- `.agents/skills/database/` — regra de versionamento de `pj_tax_config`
  por vigência (RF08/RF09).
- `.agents/skills/tecnologias/tanstack/` — uso de TanStack Table para as
  três listagens.

## Decisões técnicas (ADRs)

### ADR-001 — Toggle "ativo" em vez de exclusão para regras e fontes de renda (atende: RF04)
- **Contexto:** `recurring_rules` e `income_sources` alimentam a projeção
  financeira (skill `projecao-financeira`), que filtra por `ativo = true`.
  Era preciso decidir entre oferecer exclusão definitiva (como em
  categorias) ou apenas desativação.
- **Decisão:** nesta spec, o único controle de "remover" um registro é o
  campo `ativo`, exposto como switch direto na linha da tabela. Não há
  botão de exclusão definitiva.
- **Motivo:** decisão do usuário — evita perder histórico de vínculo
  quando `transactions` futuras referenciarem essas regras/fontes por FK, e
  cobre o caso de uso real (pausar uma conta sazonal) sem exigir recriar o
  cadastro depois.
- **Consequências:** se no futuro for necessário excluir de verdade (ex:
  cadastro criado por engano), isso exige uma spec/ADR própria revisitando
  esta decisão.

### ADR-002 — Nova vigência tributária via Route Handler decide a data, não o client (atende: RF08, RF09)
- **Contexto:** o formulário de configuração tributária precisa registrar
  uma nova vigência sem violar RF05 do PRD (nunca sobrescrever/recalcular
  vigência já fechada). Era preciso decidir se o client escolhe
  `vigencia_inicio` ou se o backend decide.
- **Decisão:** o client só envia `inss_percentual`/`simples_percentual`; o
  Route Handler consulta se existe vigência vigente e decide a data
  (fecha a atual e abre amanhã) ou, se for a primeira vigência, aceita uma
  `vigencia_inicio` escolhida pelo usuário nesse caso específico.
- **Motivo:** decisão do usuário — evita que o client precise conhecer o
  estado do banco para montar a requisição corretamente, e fecha a porta
  para o usuário criar uma vigência retroativa ou sobreposta por engano no
  fluxo comum (atualização).
- **Consequências:** o Route Handler de `pj_tax_config` tem uma
  responsabilidade a mais que os demais (decidir data), diferente do
  padrão CRUD simples usado em categorias/regras/fontes de renda.

### ADR-003 — Máscara de moeda implementada como componente próprio, sem lib externa (atende: RNF03)
- **Contexto:** nenhum campo monetário existia no projeto até esta spec.
  Era preciso decidir entre instalar uma lib de máscara (ex:
  `react-number-format`) ou implementar manualmente.
- **Decisão:** criar `components/ui/currency-input.tsx` usando
  `Intl.NumberFormat`, sem dependência nova. O componente é compartilhado
  entre `valor_fixo` (regras) e `valor_bruto` (fontes de renda) nesta spec,
  e reutilizável pela futura spec de transações (campo `valor`).
- **Motivo:** decisão do usuário — só justifica instalar uma lib externa se
  o componente for reutilizado em múltiplos lugares; construir um
  componente interno único já entrega esse reuso (2 campos nesta spec + 1
  campo já previsto na spec futura de transações) sem adicionar
  dependência.
- **Consequências:** se surgirem requisitos de máscara mais complexos
  (multi-moeda, por exemplo — hoje fora de escopo do produto), pode ser
  necessário revisitar essa decisão e migrar para uma lib.

### ADR-004 — Fontes de renda variáveis seguem o mesmo padrão fixo/variável de `recurring_rules` (atende: RF03, RF13)
- **Contexto:** o usuário é PJ com receita de nota fiscal que varia mês a
  mês (ex.: R$ 5.000 num mês, R$ 10.000 no seguinte) — um `valor_bruto`
  único e fixo por fonte de renda representa bem pró-labore, mas não nota
  fiscal variável. O produto já resolve o mesmo problema para despesas
  variáveis via `recurring_rules.tipo_valor = variavel` (RF03 do PRD,
  estimativa pela média das últimas transações reais).
- **Decisão:** `income_sources` ganha uma coluna `tipo_valor`
  (`fixo` | `variavel`), espelhando `recurring_rules`. Quando `variavel`,
  `valor_bruto` fica nulo no cadastro; a projeção futura (spec própria,
  ainda não escrita) estima o valor pela média das últimas transações
  reais recebidas daquela fonte — mesma lógica já usada para despesa
  variável (skill `projecao-financeira`).
- **Motivo:** reaproveita um padrão já validado no produto em vez de criar
  um segundo mecanismo de estimativa; mantém o cadastro simples (uma
  coluna a mais) e adia o cálculo de estimativa para a spec de projeção,
  que é onde ele já precisa existir de qualquer forma.
- **Consequências:** exige alterar manualmente a tabela `income_sources`
  já criada no Supabase (ver Riscos). Adia até a spec de projeção qualquer
  garantia de que a estimativa por média funciona bem para receita — nos
  primeiros meses sem histórico, uma fonte variável não tem de onde
  estimar (mesmo risco já aceito hoje para despesas variáveis).

### ADR-005 — Editar/excluir restrito à vigência atual, sem `[id]` na rota (atende: RF14, RF15)
- **Contexto:** o usuário pediu para corrigir um erro de digitação na
  vigência tributária mais recente sem precisar criar uma vigência nova
  por cima (o que deixaria um registro incorreto no histórico por um
  dia). Era preciso decidir o alcance de "editar"/"excluir": só a
  vigência atual, ou qualquer vigência do histórico.
- **Decisão:** `PATCH`/`DELETE /api/configuracao-tributaria` operam
  sempre sobre a vigência atual (`vigencia_fim IS NULL`) do usuário
  autenticado — nunca sobre uma vigência já fechada. Por isso a rota não
  tem `[id]`: "a vigência atual" já identifica o registro sem ambiguidade.
  `PATCH` corrige `inss_percentual`/`simples_percentual`/`valor_prolabore`
  sem tocar `vigencia_inicio`. `DELETE` remove a vigência atual e reabre a
  anterior (`vigencia_fim = null`), ou volta ao estado "nenhuma vigência"
  se não houver anterior.
- **Motivo:** decisão do usuário — vigências fechadas continuam imutáveis
  (RF05 do PRD: mudar a configuração não pode recalcular meses passados);
  só a vigência ainda aberta pode ser corrigida com segurança, já que
  nenhuma `transaction` depende dela ainda (a materialização de projeção é
  spec futura).
- **Consequências:** se no futuro a projeção passar a materializar
  `transactions` a partir da vigência atual antes dela ser fechada, esta
  decisão precisa ser revisitada — editar/excluir deixaria de ser seguro
  se já existir dado derivado da vigência em uso.

## Riscos e trade-offs

- **Risco:** nome duplicado bloqueado por constraint `unique(user_id, nome)`
  em `recurring_rules`/`income_sources` pressupõe que essa constraint já
  exista (ou seja criada) no Supabase. → Mitigação: `sdd-exec` deve
  verificar a constraint antes de implementar o mapeamento do erro `23505`
  e sinalizar se precisar ser criada manualmente pelo usuário (sem
  migration automatizada nesta fase, ver Restrições do PRD).
- **Risco:** decidir a data da nova vigência tributária no backend (ADR-002)
  exige uma leitura + escrita não atômica (verificar vigência vigente,
  depois fechar e inserir). → Mitigação: `sdd-exec` deve tratar essa
  sequência dentro de uma única função de `lib/actions/`, documentando a
  ordem das operações; sem necessidade de transação Postgres explícita
  dado o volume baixo (uso pessoal, sem concorrência).
- **Risco:** RF03/RF13 (ADR-004) exigem a coluna `income_sources.tipo_valor`
  e `valor_bruto` nullable, mas a tabela já foi criada manualmente no
  Supabase sem essa coluna. → Mitigação: o usuário deve rodar manualmente
  o `ALTER TABLE` abaixo antes de cadastrar uma fonte de renda variável
  (sem migration automatizada nesta fase, ver Restrições do PRD):
  ```sql
  alter table income_sources
    add column tipo_valor text not null default 'fixo'
      check (tipo_valor in ('fixo', 'variavel'));

  alter table income_sources
    alter column valor_bruto drop not null;
  ```

## Critérios de aceitação

- [ ] (RF01) O sistema DEVE permitir criar uma regra recorrente com todos os
  campos do modelo, persistindo corretamente `tipo_valor` e a
  obrigatoriedade condicional de `valor_fixo`.
- [ ] (RF02) QUANDO `tipo_valor = variavel` for selecionado no formulário, o
  sistema DEVE ocultar o campo `valor_fixo` e não exigi-lo na validação.
- [ ] (RF03) O sistema DEVE permitir criar uma fonte de renda com todos os
  campos do modelo (`nome`, `tipo`, `tipo_valor`, `valor_bruto`,
  `dia_recebimento`, `ativo`), persistindo a obrigatoriedade condicional de
  `valor_bruto`.
- [ ] (RF04) QUANDO o usuário alternar o switch "ativo" na tabela de regras
  ou fontes de renda, o sistema DEVE persistir a mudança sem abrir o
  dialog de edição.
- [ ] (RF05) SE o usuário tentar salvar uma regra ou fonte de renda com nome
  já usado, ENTÃO o sistema DEVE exibir um toast de erro e não persistir o
  registro duplicado.
- [ ] (RF06) SE `dia_vencimento` ou `dia_recebimento` estiver fora de
  1–31, ENTÃO o formulário DEVE bloquear o envio e exibir a mensagem de
  validação no campo.
- [ ] (RF07) O sistema DEVE exibir a vigência tributária vigente com seus
  dois percentuais formatados como porcentagem na tela.
- [ ] (RF08) QUANDO existir vigência vigente e o usuário registrar uma nova,
  o sistema DEVE fechar a vigência anterior com `vigencia_fim = hoje` e
  criar a nova com `vigencia_inicio = hoje + 1`.
- [ ] (RF09) QUANDO não existir nenhuma vigência (primeiro cadastro), o
  sistema DEVE permitir ao usuário escolher a `vigencia_inicio` livremente.
- [ ] (RF10) O sistema DEVE listar as vigências passadas em modo somente
  leitura, sem nenhuma ação de editar/excluir disponível sobre elas.
- [ ] (RF11) QUANDO o usuário digitar "11" no campo de percentual, o
  sistema DEVE enviar `0.11` ao Route Handler.
- [ ] (RF12) SE a gravação de qualquer uma das três entidades falhar por
  RLS ou erro do Postgres não mapeado, ENTÃO o sistema DEVE exibir um
  toast genérico sem vazar detalhes do erro original.
- [ ] (RF13) QUANDO `tipo_valor = variavel` for selecionado no formulário
  de fonte de renda, o sistema DEVE ocultar o campo `valor_bruto` e não
  exigi-lo na validação.
- [ ] (RF14) O sistema DEVE permitir editar `inss_percentual`,
  `simples_percentual` e `valor_prolabore` da vigência atual sem alterar
  `vigencia_inicio` nem criar uma nova vigência.
- [ ] (RF15) QUANDO o usuário excluir a vigência atual, o sistema DEVE
  reabrir a vigência anterior (se existir) ou voltar ao estado "nenhuma
  vigência configurada" (se não existir).

## Plano de implementação

1. Criar `lib/schemas/regra.schema.ts`, `lib/schemas/fonte-renda.schema.ts`
   e `lib/schemas/pj-tax-config.schema.ts` (input + leitura, zod).
2. Criar `components/ui/currency-input.tsx` (ADR-003).
3. Implementar `lib/queries` e `lib/actions` de `recurring_rules` e
   `income_sources`, espelhando `lib/actions/categorias.ts` (erro de
   domínio, mapeamento de `23505`).
4. Implementar Route Handlers `app/api/regras/` e `app/api/fontes-renda/`
   (GET/POST/PATCH), incluindo o PATCH de toggle `ativo`.
5. Implementar `hooks/use-regras.ts` e `hooks/use-fontes-renda.ts`
   (TanStack Query).
6. Implementar as telas `/regras` e `/fontes-renda`: tabela (TanStack
   Table) com switch de `ativo` na linha, e dialog de formulário
   (react-hook-form + zodResolver), reaproveitando `CurrencyInput`.
7. Implementar `lib/queries/pj-tax-config.ts` (vigente + histórico) e
   `lib/actions/pj-tax-config.ts` (nova vigência, decidindo a data
   conforme ADR-002).
8. Implementar `app/api/configuracao-tributaria/route.ts` (GET/POST).
9. Implementar `hooks/use-pj-tax-config.ts` e a tela
   `/configuracao-tributaria`: card da vigência atual + form de nova
   vigência + lista somente leitura do histórico.
10. Verificar manualmente (sem testes automatizados, ver Restrições do
    PRD): criação, duplicidade de nome, toggle ativo, e o ciclo completo de
    fechar/abrir vigência tributária (incluindo o caso "primeira
    vigência").
11. [Adendo — ADR-004] Rodar manualmente o `ALTER TABLE` de
    `income_sources` (ver Riscos), e ajustar `lib/schemas/fonte-renda.schema.ts`,
    `lib/actions/fontes-renda.ts`, `lib/queries/fontes-renda.ts`, o dialog de
    formulário e a tabela de fontes de renda para o campo `tipo_valor`
    (fixo/variável) e `valor_bruto` condicional, espelhando o que já existe
    em `recurring_rules`.
12. [Adendo — ADR-005] Implementar `atualizarVigenciaAtual` e
    `excluirVigenciaAtual` em `lib/actions/pj-tax-config.ts`; adicionar
    `PATCH`/`DELETE` em `app/api/configuracao-tributaria/route.ts`; expor
    editar/excluir no card da vigência atual (`/configuracao-tributaria`),
    reaproveitando o mesmo dialog em modo "editar".

## Skills relacionadas

- `.agents/skills/arquitetura/` — organização por tipo técnico, Route
  Handler como única via de mutation.
- `.agents/skills/convencoes/` — nomenclatura em português/snake_case
  espelhando as colunas do Supabase.
- `.agents/skills/database/` — regra de versionamento de `pj_tax_config`
  por vigência (base direta de RF08/RF09/ADR-002).
- `.agents/skills/projecao-financeira/` — o mesmo mecanismo de estimativa
  por média histórica usado para despesa variável (RF03 do PRD) é a base
  da decisão de fonte de renda variável (ADR-004); a estimativa em si é
  implementada na spec de projeção, não nesta.
- `.agents/skills/seguranca/` — RLS por `user_id`, validação zod em toda
  entrada.
- `.agents/skills/tecnologias/forms/` — react-hook-form + zod.
- `.agents/skills/tecnologias/tanstack/` — TanStack Query (dados) e
  TanStack Table (listagem).

## Checklist de autorrevisão da spec

- [x] Nenhum marcador `[NECESSITA CLARIFICAÇÃO]` pendente.
- [x] Todo RF é observável, testável e usa um padrão EARS.
- [x] Todo RF rastreia a uma história de usuário; todo critério rastreia a
  um RF.
- [x] "Fora do escopo" está preenchido.
- [x] RNF são mensuráveis (sem termos vagos).
- [x] Critérios de aceitação são verificáveis.
- [x] Toda ADR tem motivo e alternativas descartadas.
- [x] A spec não contém código de produção (descreve o quê/porquê, não o
  como).
- [x] Sem complexidade não justificada (sem "pode vir a precisar").
