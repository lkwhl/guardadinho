# Spec 036 — Módulo Casa: contas da casa agrupadas em uma página

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia.

| Campo | Valor |
|-------|-------|
| ID | 036 |
| Slug | `modulo-casa` |
| Status | Concluída |
| Criada em | 2026-10-14 |
| Atualizada em | 2026-10-15 |
| Responsável | Usuário (dono do produto) |

Origem: GitHub Project "Guardadinho" — issue #3 (Novo módulo "Casa").

## Objetivo

Reunir em uma única página tudo o que o usuário gasta com a casa (móveis, água, luz,
internet, gato…) — contas recorrentes, lançamentos do mês, dívidas e totais — e
permitir cadastrar uma conta nova da casa sem passar por várias telas. É uma visão
agrupada e simplificada sobre os mesmos dados do PRD; marcar como pago continua em
Transações.

## Contexto

- A spec 032 (Concluída) criou `categories.subtipo` com lista fixa; `casa` é um
  subtipo de despesa (`src/lib/schemas/categoria.schema.ts:9-23`, CHECK
  `categories_subtipo_check`).
- Hoje as contas da casa estão espalhadas: regras em Contas Recorrentes (`/regras`),
  lançamentos em Transações (`/transacoes`) e parcelamentos em Dívidas (`/dividas`).
- Não existe forma de criar uma despesa avulsa: toda transação nasce de regra, fonte
  de renda ou dívida. `/api/transacoes` só tem `GET` (lista por mês) e
  `/api/transacoes/[id]` só tem `PATCH` (marcar como paga) e `DELETE` (projeção
  gerada). `transactions.origem` já aceita `manual` (`transacao.schema.ts:16`).
- `transactions` não tem descrição; avulsas seriam identificáveis só por categoria e
  data.
- Menu: `src/components/layout/navegacao.ts` (`NAV_PRINCIPAL`, `NAV_MAIS`).

## Escopo

**Dentro do escopo**
- Página `/casa` no menu principal (desktop) e em "Mais" (mobile).
- Visão filtrada por categorias de subtipo `casa`: contas recorrentes, transações do
  mês selecionado (pagas e a pagar), dívidas e totais (mês, próximos 12 meses,
  distribuição por categoria).
- Cadastro de conta nova: conta recorrente **ou** despesa avulsa, com categoria
  restrita ao subtipo Casa; ambas aparecem em Transações.
- Edição e desativação de contas recorrentes Casa; edição e exclusão de avulsas Casa
  a pagar.
- Cadastro de despesa avulsa como capacidade geral (endpoint), reutilizada pela spec
  037 para aportes.
- Coluna opcional `transactions.descricao`, exibida em Transações e na Casa.

**Fora do escopo**
- Marcar como paga a partir da Casa (continua só em Transações).
- Criar ou editar dívidas a partir da Casa (só listagem; ação continua em Dívidas).
- Criar categoria a partir da Casa (continua em Categorias / `CategoriaSelect`).
- Tela de cadastro de avulsa em Transações (o endpoint existe, mas a UI desta spec é
  só a da Casa — e a da spec 037 para aportes).
- Editar/excluir avulsas já pagas.
- Metas ou orçamento da casa, alertas, comparação com meses anteriores.
- Feature flag para a Casa (fica sempre ligada).

## Histórias de usuário

- **HU01** — Como usuário, quero ver em uma página só as contas recorrentes, os
  lançamentos do mês e as dívidas da casa, para não precisar procurar em três telas.
- **HU02** — Como usuário, quero ver quanto a casa custa no mês, nos próximos 12 meses
  e por categoria, para entender o peso da casa no orçamento.
- **HU03** — Como usuário, quero cadastrar uma conta nova da casa (recorrente ou
  avulsa) direto na Casa, para que ela entre na projeção e em Transações.
- **HU04** — Como usuário, quero editar ou remover contas da casa que cadastrei, para
  corrigir erros sem ir a outra tela.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário autenticado | Visualiza a Casa, cadastra/edita/remove contas da casa |

## Requisitos Funcionais (EARS)

Definições:
- **Categoria Casa** = categoria com `tipo = despesa` e `subtipo = casa`.
- **Item Casa** = regra, transação ou dívida cuja categoria é Categoria Casa.
- **Avulsa** = transação `tipo = despesa`, `origem = manual`, sem `recurring_rule_id`,
  `divida_id` nem `income_source_id`.

- **RF01** (HU01) — O sistema DEVE exibir o item "Casa" no menu principal do desktop
  (após Dívidas) e em "Mais" no mobile, levando a `/casa`. _(ubíquo)_
- **RF02** (HU01) — O sistema DEVE listar na Casa as contas recorrentes ativas com
  Categoria Casa, com nome, categoria, valor (fixo ou estimado, indicando qual),
  frequência e dia de vencimento. _(ubíquo)_
- **RF03** (HU01) — O sistema DEVE listar na Casa as transações de despesa com
  Categoria Casa do mês selecionado (padrão: mês atual), com data, descrição (se
  houver), categoria, valor, origem (recorrente, dívida ou avulsa) e situação (pago /
  a pagar). _(ubíquo)_
- **RF04** (HU01) — QUANDO o usuário trocar o mês selecionado, o sistema DEVE
  atualizar a lista de transações e o total do mês para o mês escolhido. _(evento)_
- **RF05** (HU01) — O sistema DEVE listar na Casa as dívidas ativas com Categoria
  Casa, com nome, parcelas pagas/total (com o ajuste da spec 032) e valor da
  parcela, com link para a página de Dívidas. _(ubíquo)_
- **RF06** (HU02) — O sistema DEVE exibir: total Casa do mês selecionado (pago, a
  pagar e soma); total Casa previsto dos próximos 12 meses (mês seguinte ao atual
  até 12 meses depois, mesmo intervalo da spec 033 RF04); e a distribuição desse
  total de 12 meses por categoria. _(ubíquo)_
- **RF07** (HU03) — QUANDO o usuário acionar "Nova conta", o sistema DEVE perguntar
  se é conta recorrente ou despesa avulsa e abrir o formulário correspondente com o
  seletor de categoria restrito a Categorias Casa. _(evento)_
- **RF08** (HU03) — QUANDO o usuário salvar uma conta recorrente pela Casa, o sistema
  DEVE criá-la com as mesmas regras e validações de Contas Recorrentes, e ela DEVE
  aparecer também em `/regras`. _(evento)_
- **RF09** (HU03) — QUANDO o usuário salvar uma despesa avulsa pela Casa (categoria,
  data, valor e descrição opcional), o sistema DEVE criar uma transação Avulsa com
  `pago = false` e `mes_referencia` derivado da data, que DEVE aparecer em
  Transações no mês correspondente, onde pode ser marcada como paga. _(evento)_
- **RF10** (HU03, HU04) — SE a categoria enviada para uma conta criada ou editada
  pela Casa não for Categoria Casa do próprio usuário, ENTÃO o sistema DEVE
  rejeitar com mensagem em português. _(indesejado)_
- **RF11** (HU04) — QUANDO o usuário editar uma conta recorrente Casa, o sistema DEVE
  aplicar a mesma edição de Contas Recorrentes; QUANDO desativá-la, o sistema DEVE
  aplicar o mesmo comportamento de desativação da spec 028 (vai para o Arquivo).
  _(evento)_
- **RF12** (HU04) — QUANDO o usuário editar ou excluir uma Avulsa a pagar, o sistema
  DEVE atualizar categoria, data, valor e descrição ou removê-la, refletindo em
  Transações. _(evento)_
- **RF13** (HU04) — SE a Avulsa estiver paga, ENTÃO o sistema DEVE recusar edição e
  exclusão (UI sem as ações; API responde erro em português). _(indesejado)_
- **RF14** (HU04) — O sistema NÃO DEVE oferecer edição nem exclusão pela Casa para
  transações geradas por regra ou dívida, nem a ação de marcar como paga.
  _(ubíquo)_
- **RF15** (HU01) — ENQUANTO o usuário não tiver nenhuma Categoria Casa, o sistema
  DEVE exibir um estado vazio explicando que é preciso criar uma categoria de
  despesa com subtipo Casa, com link para Categorias. _(estado)_
- **RF16** (HU01, HU02) — SE a requisição de dados da Casa falhar, ENTÃO o sistema
  DEVE exibir mensagem de erro em português com ação "Tentar novamente". _(indesejado)_
- **RF17** (HU03) — O sistema DEVE exibir a descrição das transações, quando houver,
  na lista de Transações. _(ubíquo)_

## Requisitos Não-Funcionais

- **RNF01** — Herda as restrições do PRD (→ Restrições): free tier, timezone
  `America/Sao_Paulo` para o mês atual, sem testes automatizados.
- **RNF02** — A Casa DEVE carregar seus dados com no máximo 1 requisição por mês
  selecionado (endpoint consolidado de leitura).
- **RNF03** — Toda leitura e escrita via client Supabase server-side da sessão, com
  RLS por `user_id` (skill `seguranca`); a validação de "Categoria Casa" ocorre no
  servidor (zod + checagem da categoria), não só no client.
- **RNF04** — Layout responsivo no padrão da spec 035 (tabelas viram cards abaixo de
  980px; diálogos viram folha inferior no mobile).
- **RNF05** — `descricao` limitada a 120 caracteres.

## Design técnico

- **Leitura:** `GET /api/casa?mes=YYYY-MM` (Route Handler → query em
  `src/lib/queries/casa.ts`). Busca as Categorias Casa do usuário e, filtrando por
  elas: regras ativas, transações do mês selecionado, transações dos próximos 12
  meses (para total e distribuição) e dívidas ativas (reaproveitando
  `listarDividasComStatus`). Agregação em memória.
- **Conta recorrente:** reaproveita `POST /api/regras` e `PATCH /api/regras/[id]`
  (`criarRegra`/`atualizarRegra`); o formulário existente de regra recebe a lista de
  categorias filtrada. Validação "Categoria Casa" fica no client e é reforçada no
  servidor por um parâmetro opcional/rota específica (ADR-002).
- **Avulsa:** novo recurso `POST /api/transacoes/avulsas`,
  `PATCH /api/transacoes/avulsas/[id]` e `DELETE /api/transacoes/avulsas/[id]`, com
  schema zod próprio e actions em `src/lib/actions/transacoes.ts`. O `POST` aceita
  `pago` (padrão `false`) para que a spec 037 registre aportes já pagos; a UI da
  Casa nunca envia `pago = true`.
- **Schema:** coluna `transactions.descricao text null` com CHECK de tamanho ≤ 120.
- **Página:** `src/app/(dashboard)/casa/page.tsx` + componentes em
  `src/components/casa/` + hook TanStack Query `use-casa.ts`; mutations invalidam
  `casa`, `transacoes` e `regras`.
- **Menu:** `CASA` em `NAV_PRINCIPAL` (após Dívidas) e em `NAV_MAIS`.

### Contratos (API / dados)

Migração (aplicar manualmente no Supabase):

```sql
alter table transactions add column descricao text null
  check (descricao is null or char_length(descricao) <= 120);
```

`GET /api/casa?mes=2026-10` → `200`:

```json
{
  "mes": "2026-10",
  "sem_categorias": false,
  "regras": [
    { "id": "uuid", "nome": "Luz", "categoria_nome": "Energia", "tipo_valor": "variavel",
      "valor": 180.0, "frequencia": "mensal", "dia_vencimento": 15 }
  ],
  "transacoes": [
    { "id": "uuid", "data": "2026-10-15", "descricao": null, "categoria_nome": "Energia",
      "valor": 180.0, "origem": "regra", "pago": false, "editavel": false }
  ],
  "dividas": [
    { "id": "uuid", "nome": "Sofá", "parcelas_pagas": 3, "total_parcelas": 10,
      "valor_parcela": 250.0 }
  ],
  "totais": {
    "mes": { "pago": 420.0, "a_pagar": 560.0, "total": 980.0 },
    "proximos_12": 11760.0,
    "distribuicao_12": [{ "categoria_id": "uuid", "nome": "Energia", "valor": 2160.0 }]
  }
}
```

- `origem` ∈ `regra | divida | avulsa`; `editavel = true` só para Avulsa com
  `pago = false`.

`POST /api/transacoes/avulsas`:

```json
{ "categoria_id": "uuid", "data": "2026-10-20", "valor": 1200.0,
  "descricao": "Sofá", "pago": false }
```

→ `201` com a transação; `400` "Dados inválidos"; `422` se a categoria não for de
despesa do usuário (ou, vindo da Casa, não for Categoria Casa).

`PATCH /api/transacoes/avulsas/[id]` (mesmos campos, sem `pago`) e
`DELETE /api/transacoes/avulsas/[id]` → `409` "Despesa já paga não pode ser
alterada" se `pago = true`; `404` se não for Avulsa do usuário.

### Integrações externas

Nenhuma.

## Dependências

- **Spec 032** (subtipos de categoria) — Concluída.
- **Spec 028** (Arquivo / desativação de regras).
- **Spec 035** (padrões mobile e menu "Mais").
- **Spec 037** reutiliza o cadastro de Avulsa desta spec — implementar a 036 antes.

## Decisões técnicas (ADRs)

### ADR-001 — Casa é uma visão filtrada por subtipo, sem tabela própria (atende: RF02–RF06)
- **Contexto:** a issue pede agrupar e simplificar a visualização das contas da casa.
- **Decisão:** a Casa lê regras, transações e dívidas existentes filtrando por
  `categories.subtipo = 'casa'`.
- **Motivo:** uma única fonte de verdade; o que é cadastrado na Casa aparece no resto
  do app e vice-versa. Descartado: tabela/entidade "conta da casa" própria
  (duplicaria dados e projeção).
- **Consequências:** mudar o subtipo de uma categoria move seus itens para dentro ou
  fora da Casa.

### ADR-002 — Validação de Categoria Casa no servidor para criações pela Casa (atende: RF10)
- **Contexto:** os endpoints de regra aceitam qualquer categoria de despesa.
- **Decisão:** criações/edições disparadas pela Casa informam o contexto (ex.:
  `?contexto=casa` ou rota dedicada) e o servidor valida o subtipo.
- **Motivo:** não confiar só no filtro do client (skill `seguranca`). Descartado:
  validar só no formulário.
- **Consequências:** os endpoints de regra ganham um parâmetro opcional; o
  comportamento sem ele não muda.

### ADR-003 — Despesa avulsa como recurso próprio `/api/transacoes/avulsas` (atende: RF09, RF12, RF13)
- **Contexto:** não existe criação manual de transação; `PATCH /api/transacoes/[id]`
  já significa "marcar como paga".
- **Decisão:** rotas novas para criar/editar/excluir Avulsa, restritas a
  `origem = manual` sem vínculos, com edição/exclusão só enquanto `pago = false`.
- **Motivo:** não sobrecarregar o contrato de "marcar como paga"; reaproveitável
  pela spec 037. Descartados: estender o `PATCH` existente (ambíguo); bloquear
  sempre a exclusão (impede corrigir erro de cadastro).
- **Consequências:** avulsas pagas ficam imutáveis, preservando o histórico do
  dashboard (spec 033).

### ADR-004 — `transactions.descricao` opcional (atende: RF03, RF09, RF17)
- **Contexto:** avulsas (sofá, ração) não têm regra nem dívida para dar nome.
- **Decisão:** coluna `descricao` opcional, até 120 caracteres.
- **Motivo:** identificar a avulsa sem criar uma categoria por item. Descartado:
  identificar só por categoria e data.
- **Consequências:** transações antigas ficam com `descricao = null`; Transações
  passa a exibir a descrição quando houver.

## Riscos e trade-offs

- Usuário sem nenhuma categoria marcada como Casa (migração da 032 colocou as
  existentes em "Outros") → Casa vazia; RF15 orienta a reclassificar em Categorias.
- Avulsa a pagar em mês passado nunca confirmada some do histórico do dashboard
  (spec 033 ADR-003) → aparece na Casa como "a pagar" no mês dela, lembrando de
  confirmar ou excluir.
- `GET /api/casa` lê 13 meses de transações → volume pessoal baixo; mesmo padrão da
  spec 033.

## Critérios de aceitação

- [ ] (RF01) "Casa" aparece no menu principal após Dívidas e em "Mais" no mobile.
- [ ] (RF02) Com regras "Luz" (Categoria Casa) e "Netflix" (subtipo Assinaturas),
  só "Luz" aparece na Casa.
- [ ] (RF03, RF04) Trocar o mês para nov/2026 lista só as transações Casa de
  nov/2026, com situação pago/a pagar.
- [ ] (RF05) Uma dívida "Sofá" com categoria Casa, 1/7 + ajuste de 5, aparece como
  6/7 com link para Dívidas.
- [ ] (RF06) Em out/2026, o total de 12 meses soma nov/2026–out/2027 e a
  distribuição por categoria soma o mesmo valor.
- [ ] (RF07, RF08) Criar a conta recorrente "Internet" pela Casa faz ela aparecer em
  `/regras` e suas projeções em Transações após materializar.
- [ ] (RF07, RF09) Criar a avulsa "Ração" de R$ 150 em 20/10 faz ela aparecer em
  Transações de out/2026 como a pagar, com descrição "Ração", podendo ser marcada
  como paga lá.
- [ ] (RF10) Enviar à API, no contexto Casa, uma categoria de subtipo Lazer retorna
  erro em português e nada é criado.
- [ ] (RF11) Desativar "Internet" pela Casa remove-a da lista e ela aparece no
  Arquivo.
- [ ] (RF12, RF13) A avulsa a pagar pode ser editada e excluída; depois de marcada
  como paga em Transações, a Casa não mostra as ações e a API responde 409.
- [ ] (RF14) Transações de regra/dívida na Casa não têm ações de editar, excluir ou
  marcar como paga.
- [ ] (RF15) Sem Categoria Casa, a página mostra estado vazio com link para
  Categorias.
- [ ] (RF16) Com o endpoint falhando, aparece erro em português e "Tentar novamente".
- [ ] `npm run lint` e `npm run typecheck` passam.

## Plano de implementação

1. Migração `transactions.descricao`; atualizar `transacao.schema.ts` e a tabela de
   Transações (RF17).
2. Schema + actions + rotas `/api/transacoes/avulsas` (POST/PATCH/DELETE).
3. Validação de contexto Casa nas rotas de regra e de avulsa.
4. Query + `GET /api/casa`; hook `use-casa.ts`.
5. Página `/casa` e componentes (totais, distribuição, listas, diálogo "Nova conta",
   estados vazio/erro); reaproveitar formulário de regra com categorias filtradas.
6. Item "Casa" em `navegacao.ts`.
7. Validar critérios manualmente; lint + typecheck.

## Skills relacionadas

- `.agents/skills/arquitetura/` — Route Handlers para leitura e mutations, queries em
  `src/lib/queries/`.
- `.agents/skills/database/` — coluna nova em `transactions`.
- `.agents/skills/seguranca/` — RLS, validação de categoria no servidor.
- `.agents/skills/tecnologias/forms/` — formulários de regra e avulsa (react-hook-form
  + zod).
- `.agents/skills/tecnologias/tanstack/` — hook da Casa e invalidações.
- `.agents/skills/tecnologias/recharts/` — distribuição por categoria.
- `.agents/skills/convencoes/` — nomes em português/snake_case, mensagens pt-BR.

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
