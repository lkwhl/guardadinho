# Spec 004 — Pró-labore derivado da nota fiscal e distribuição de lucros

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia.

| Campo | Valor |
|-------|-------|
| ID | 004 |
| Slug | `prolabore-distribuicao-lucros` |
| Status | Concluída |
| Criada em | 2026-07-06 |
| Atualizada em | 2026-07-06 |
| Responsável | Usuário (dono do produto) |

## Objetivo

Corrigir o modelo de renda PJ do Guardadinho para refletir como o dinheiro
realmente entra: o usuário recebe **um** valor de nota fiscal por mês, do
qual retira **pró-labore** (sujeito a INSS) e o restante fica como
**distribuição de lucros** (isenta) — em vez do modelo atual, que trata
pró-labore e nota fiscal como duas fontes de renda independentes, cada uma
tributada isoladamente. Sem essa correção, a futura projeção de saldo
(HU05/HU06 do PRD) calcularia a receita líquida de forma incorreta.

## Contexto

A spec 003 (`003-regras-fontes-tributos.md`, já **Concluída**) implementou
`income_sources` com um tipo `prolabore` tratado como fonte de renda
independente, e `pj_tax_config` com `inss_percentual` aplicado sobre
`income_sources` do tipo `prolabore` e `simples_percentual` sobre o tipo
`nota_fiscal` — isso espelha o RF04/RF05 do PRD tal como escritos hoje.

Na prática (confirmado pelo usuário), pró-labore não é recebido de forma
independente: ele é uma parcela retirada do valor bruto da nota fiscal, e o
que sobra depois de descontar pró-labore, INSS (sobre o pró-labore) e
Simples Nacional (sobre o valor bruto da nota fiscal inteira) é distribuição
de lucros, isenta. O modelo "flat" atual (dois tipos de renda tributados
isoladamente) está incorreto e precisa ser revisado antes que a spec de
projeção financeira (ainda não escrita) seja construída em cima dele.

Esta spec **revisa** parte do modelo entregue pela spec 003 e supera a
descrição de RF04/RF05 do PRD — o PRD em si não é alterado neste fluxo
(`sdd-spec` não edita `.spec/prd.md`); a atualização do PRD acontece na
implementação (`sdd-exec`), que propaga ADRs e pode ajustar RF/modelo de
dados conforme as regras dessa skill.

## Escopo

**Dentro do escopo**
- `pj_tax_config` ganha uma nova coluna `valor_prolabore` (decimal, valor
  fixo em R$), versionada na **mesma vigência** de `inss_percentual` e
  `simples_percentual` — mesmo fluxo de fechar a vigência atual e abrir uma
  nova (RF08/RF09 da spec 003), sem criar um segundo mecanismo de vigência.
- `income_sources.tipo` perde a opção `prolabore` — passa a aceitar apenas
  `nota_fiscal` | `outro`.
- Ajuste do formulário e da tabela de configuração tributária para incluir
  o campo de pró-labore (criação, edição/nova vigência, exibição no card
  atual e no histórico).
- Ajuste do formulário e da tabela de fontes de renda para remover a opção
  `prolabore` do seletor de tipo.
- Documentação da fórmula de cálculo (INSS sobre pró-labore, Simples sobre
  nota fiscal bruta, distribuição de lucros como resto) como requisito
  funcional — a **implementação do cálculo** (materializar em
  `transactions`, exibir num dashboard) fica para a spec de projeção
  financeira futura, que consome este modelo já corrigido.

**Fora do escopo**
- Cálculo ou exibição real de INSS/Simples/distribuição de lucros/saldo em
  qualquer tela — nenhuma tela nova de "resumo do mês" é criada nesta spec.
  A fórmula é documentada como requisito para a spec de projeção
  implementar.
- Materialização de projeção para N meses futuros (RF02/RF06 do PRD) —
  spec futura própria.
- Lançamento manual de transações reais (`transactions`) — spec futura
  "Transações", como já registrado na spec 003.
- Cálculo automático de teto/piso de INSS, IRPF/IRRF sobre pró-labore ou
  qualquer outro imposto além de INSS (sobre pró-labore) e Simples Nacional
  (sobre a nota fiscal) — fora do escopo do produto (ver PRD → Escopo).
- Migração de dados de fontes de renda existentes do tipo `prolabore` — o
  usuário confirmou não ter nenhum registro desse tipo cadastrado hoje.
- Validar se `valor_prolabore` excede o valor da nota fiscal do mês (isso
  só faz sentido quando o cálculo real existir, na spec de projeção — ver
  Riscos).

## Histórias de usuário

- **HU01** — Como usuário PJ com renda variável (nota fiscal diferente a
  cada mês), quero que o app entenda que pró-labore é uma retirada da
  minha nota fiscal (não uma renda separada), para que o cálculo de
  quanto sobra reflita como o dinheiro realmente circula na minha empresa.
- **HU02** — Como usuário, quero configurar um valor fixo de pró-labore
  junto com os percentuais de INSS e Simples Nacional, para que o app
  saiba, a partir de agora, qual parcela da nota fiscal é pró-labore e
  qual é distribuição de lucros.
- **HU03** — Como usuário, quero que mudar o valor do pró-labore siga a
  mesma regra de vigência dos percentuais tributários, para que uma
  mudança no valor do pró-labore não recalcule silenciosamente meses
  passados (mesma garantia que já vale para INSS/Simples, RF05 do PRD).

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário autenticado (único usuário da V1, PJ Microempresa/Simples Nacional) | Configura o valor de pró-labore junto com os percentuais tributários; cadastra fontes de renda sem mais poder marcar o tipo "prolabore" |

## Requisitos Funcionais (EARS)

- **RF01** (HU02) — O sistema DEVE permitir registrar, junto com
  `inss_percentual` e `simples_percentual`, um `valor_prolabore` (decimal,
  valor fixo em reais) como parte da mesma vigência de `pj_tax_config`.
  _(ubíquo)_
- **RF02** (HU03) — QUANDO o usuário registrar uma nova vigência
  tributária, o sistema DEVE aplicar a `valor_prolabore` a mesma regra já
  existente para os percentuais (RF08/RF09 da spec 003): fecha a vigência
  atual e abre a nova a partir de amanhã, ou — se for a primeira vigência
  — aceita a data escolhida pelo usuário. _(evento)_
- **RF03** (HU02) — SE o usuário informar `valor_prolabore` menor ou igual
  a zero, ENTÃO o sistema DEVE recusar o envio do formulário antes de
  chamar o Route Handler. _(indesejado)_
- **RF04** (HU01) — O sistema DEVE remover a opção `prolabore` do campo
  `tipo` de `income_sources`, restando apenas `nota_fiscal` e `outro`.
  _(ubíquo)_
- **RF05** (HU01) — O sistema DEVE documentar, como requisito para a
  futura spec de projeção financeira, a seguinte fórmula de cálculo da
  renda líquida PJ a partir de uma `income_source` do tipo `nota_fiscal`
  ativa e da `pj_tax_config` vigente no mês de referência:
  - `inss = valor_prolabore × inss_percentual`
  - `simples = valor_bruto_nota_fiscal × simples_percentual`
  - `distribuicao_lucros = valor_bruto_nota_fiscal − valor_prolabore − inss − simples`
  - `prolabore_liquido = valor_prolabore − inss`
  - despesas recorrentes (`recurring_rules`) são deduzidas depois, no
    saldo final projetado (`prolabore_liquido + distribuicao_lucros −
    despesas`), e não entram no cálculo de `distribuicao_lucros`.
  _(ubíquo)_

## Requisitos Não-Funcionais

- **RNF01** — A alteração de schema (`income_sources.tipo`,
  `pj_tax_config.valor_prolabore`) DEVE ser aplicada via `ALTER TABLE`
  documentado nesta spec e executado manualmente pelo usuário no Supabase
  — sem migration automatizada, consistente com as Restrições do PRD.
- **RNF02** — A validação de `valor_prolabore` DEVE usar o mesmo schema
  zod compartilhado entre formulário e Route Handler já estabelecido para
  `pj_tax_config` (RNF01 da spec 003).

## Design técnico

Estende o que a spec 003 já implementou, sem introduzir camada nova:

- `lib/schemas/pj-tax-config.schema.ts`: adiciona `valor_prolabore` ao
  schema do formulário (`criarPjTaxConfigFormSchema`, valor em R$, sem
  conversão de escala como os percentuais) e ao `PjTaxConfigInputSchema`/
  `PjTaxConfigSchema` (leitura).
- `lib/actions/pj-tax-config.ts`: `criarNovaVigenciaTributaria` passa a
  gravar `valor_prolabore` junto com os percentuais na mesma linha
  inserida (mesma decisão de data já implementada, ADR-002 da spec 003).
- `lib/schemas/fonte-renda.schema.ts`: remove `"prolabore"` do enum de
  `tipo` (fica `["nota_fiscal", "outro"]`).
- `components/configuracao-tributaria/pj-tax-config-form-dialog.tsx`:
  novo campo "Pró-labore (R$)" (`CurrencyInput`, reaproveitando o
  componente já criado na spec 003), exibido nos dois fluxos (primeira
  vigência e atualização).
- `components/configuracao-tributaria/...` (card da vigência atual e
  tabela de histórico): exibir `valor_prolabore` formatado como moeda.
- `components/fontes-renda/fonte-renda-form-dialog.tsx` e
  `fontes-renda-table.tsx`: remover a opção/label `prolabore` do seletor e
  do mapa de labels de tipo.

### Contratos (API / dados)

**`POST /api/configuracao-tributaria`** → body passa a incluir
`valor_prolabore` (decimal, reais): `{ inss_percentual, simples_percentual,
valor_prolabore, vigencia_inicio? }` → `201 PjTaxConfig` (resposta também
inclui `valor_prolabore`).

**`POST /api/fontes-renda`** / **`PATCH /api/fontes-renda/[id]`** → o
campo `tipo` não aceita mais `"prolabore"` (`400` se enviado).

Modelo de dados (altera o que a spec 003 fixou):

```sql
alter table pj_tax_config
  add column valor_prolabore numeric not null default 0;

alter table income_sources
  drop constraint if exists income_sources_tipo_check;

alter table income_sources
  add constraint income_sources_tipo_check
    check (tipo in ('nota_fiscal', 'outro'));
```

O `default 0` em `valor_prolabore` existe só para permitir o `ALTER TABLE`
em uma tabela que já tem linhas (vigências já criadas na spec 003); o
usuário deve registrar uma nova vigência logo em seguida com o valor real
de pró-labore (RF02), já que vigências antigas não são recalculadas
(RF05 do PRD).

### Integrações externas

Nenhuma — mesma superfície da spec 003 (Supabase Postgres + Auth + RLS).

## Dependências

- Spec 003 (`003-regras-fontes-tributos.md`, **Concluída**) — esta spec
  revisa o CRUD de `pj_tax_config` e `income_sources` que ela entregou.
- PRD (`.spec/prd.md`) → RF04/RF05, Modelo de dados (`income_sources`,
  `pj_tax_config`) — descrevem o modelo "flat" anterior; ficam
  desatualizados até a implementação desta spec propagar o ajuste (via
  `sdd-exec`, fora do fluxo do `sdd-spec`).
- `.agents/skills/database/` — regra de versionamento por vigência,
  estendida para incluir `valor_prolabore`.
- `.agents/skills/projecao-financeira/` — consumidor futuro da fórmula
  documentada em RF05; esta spec não implementa o cálculo, só o modelo.

## Decisões técnicas (ADRs)

### ADR-001 — Pró-labore é um valor fixo em R$, não um percentual da nota fiscal (atende: RF01)
- **Contexto:** era preciso decidir se `valor_prolabore` acompanha o valor
  da nota fiscal (percentual) ou é um valor fixo independente da variação
  mensal da NF.
- **Decisão:** `valor_prolabore` é um valor fixo em reais, configurado
  pelo usuário, independente do valor da nota fiscal em cada mês.
- **Motivo:** decisão do usuário — reflete a prática comum de manter
  pró-labore baixo e estável (para otimizar INSS) e tirar o excedente como
  distribuição de lucros isenta, que é justamente o que varia com a
  receita.
- **Consequências:** em meses de nota fiscal baixa, `valor_prolabore` pode
  superar o valor bruto da NF, gerando `distribuicao_lucros` negativa — a
  spec de projeção futura precisa decidir como tratar esse caso (ver
  Riscos), já que esta spec não implementa o cálculo.

### ADR-002 — `valor_prolabore` versionado na mesma vigência de `pj_tax_config` (atende: RF02, HU03)
- **Contexto:** era preciso decidir entre um mecanismo de vigência próprio
  para `valor_prolabore` ou reaproveitar o já existente para os
  percentuais tributários.
- **Decisão:** `valor_prolabore` é mais uma coluna da mesma linha/vigência
  de `pj_tax_config` — muda exatamente pelo mesmo fluxo (RF08/RF09 da spec
  003: fecha a vigência atual, abre uma nova a partir de amanhã, ou aceita
  data escolhida na primeira vigência).
- **Motivo:** decisão do usuário — evita duas fontes de verdade sobre
  "quando cada configuração tributária valia" e reaproveita a garantia já
  validada de que mudar a configuração não recalcula meses passados
  (RF05 do PRD).
- **Consequências:** o usuário não pode mudar só o pró-labore sem também
  reafirmar os percentuais tributários vigentes (e vice-versa) — qualquer
  mudança em um dos três valores fecha e reabre a vigência inteira.

### ADR-003 — Remoção do tipo `prolabore` de `income_sources`, sem migração de dados (atende: RF04)
- **Contexto:** com pró-labore agora derivado da nota fiscal + configuração
  tributária, manter `income_sources.tipo = 'prolabore'` criaria duas
  formas conflitantes de representar a mesma coisa.
- **Decisão:** remover `prolabore` do enum de `tipo` em `income_sources`,
  restando `nota_fiscal` e `outro`. Sem rotina de migração de dados — o
  usuário confirmou não ter nenhum registro desse tipo hoje.
- **Motivo:** decisão do usuário — falta um caso de uso real para pró-labore
  como fonte de renda independente depois desta mudança; manter as duas
  opções confundiria qual delas o cálculo de projeção deve usar.
- **Consequências:** se o usuário já tivesse dados do tipo `prolabore`,
  esta spec teria de tratar a migração (fora de escopo aqui, ver Riscos —
  registrado só como nota, já que não se aplica ao estado atual).

## Riscos e trade-offs

- **Risco:** `valor_prolabore` pode ser maior que o valor bruto da nota
  fiscal em um mês de receita baixa (renda variável, ver histórico da
  conversa desta sessão), resultando em `distribuicao_lucros` negativa. →
  Mitigação: esta spec não calcula nada (ver Escopo); a spec de projeção
  financeira futura deve decidir explicitamente o comportamento (bloquear,
  avisar, ou permitir saldo negativo) antes de materializar transações a
  partir dessa fórmula.
- **Risco:** o `ALTER TABLE` com `default 0` em `valor_prolabore` deixa
  vigências antigas (já criadas na spec 003) com pró-labore zerado até o
  usuário registrar uma nova vigência. → Mitigação: o usuário deve
  registrar uma nova vigência tributária logo após rodar a migration,
  informando o `valor_prolabore` real (documentado no Design técnico).
- **Risco:** RF04/RF05 do PRD ainda descrevem o modelo "flat" antigo até a
  implementação desta spec propagar a correção. → Mitigação: `sdd-exec`
  deve, ao concluir esta spec, propagar a ADR e sinalizar que o PRD
  precisa de revisão (ou disparar `sdd-enhance` conforme o usuário
  preferir), já que `sdd-spec` não edita `.spec/prd.md`.

## Critérios de aceitação

- [ ] (RF01) O sistema DEVE permitir registrar `valor_prolabore` junto com
  `inss_percentual` e `simples_percentual` na mesma vigência.
- [ ] (RF02) QUANDO o usuário registrar uma nova vigência com uma já
  vigente, o sistema DEVE fechar a atual e abrir a nova (incluindo o novo
  `valor_prolabore`) a partir de amanhã; QUANDO for a primeira vigência, o
  sistema DEVE aceitar a data escolhida pelo usuário.
- [ ] (RF03) SE `valor_prolabore` for menor ou igual a zero, ENTÃO o
  formulário DEVE bloquear o envio e exibir mensagem de validação no
  campo.
- [ ] (RF04) O sistema DEVE impedir a criação/edição de uma fonte de renda
  com `tipo = "prolabore"` — a opção não aparece no formulário e o Route
  Handler rejeita o valor caso enviado diretamente.
- [ ] (RF05) A fórmula de cálculo (INSS sobre pró-labore, Simples sobre
  nota fiscal bruta, distribuição de lucros como resto, despesas deduzidas
  depois no saldo final) DEVE estar documentada nesta spec de forma
  verificável, pronta para a spec de projeção implementar sem ambiguidade.

## Plano de implementação

1. Rodar manualmente no Supabase o `ALTER TABLE` documentado em Design
   técnico (`pj_tax_config.valor_prolabore`, constraint de
   `income_sources.tipo`).
2. Atualizar `lib/schemas/pj-tax-config.schema.ts` (form schema e input
   schema) e `lib/actions/pj-tax-config.ts` (gravar `valor_prolabore` na
   mesma operação de nova vigência).
3. Atualizar `app/api/configuracao-tributaria/route.ts` conforme o novo
   contrato (campo adicional no body).
4. Atualizar `pj-tax-config-form-dialog.tsx` (novo campo `CurrencyInput`
   de pró-labore) e o card/histórico da tela de configuração tributária
   para exibir `valor_prolabore`.
5. Remover `"prolabore"` de `lib/schemas/fonte-renda.schema.ts` (enum de
   `tipo`) e dos labels/opções em `fonte-renda-form-dialog.tsx` e
   `fontes-renda-table.tsx`.
6. Verificar manualmente (sem testes automatizados, ver Restrições do
   PRD): criação da primeira vigência com pró-labore, atualização de
   vigência preservando a regra de fechar/abrir, histórico exibindo o
   valor correto por vigência, e ausência da opção "prolabore" no
   cadastro de fontes de renda.

## Skills relacionadas

- `.agents/skills/database/` — versionamento por vigência, agora incluindo
  `valor_prolabore`.
- `.agents/skills/seguranca/` — validação zod do novo campo, RLS inalterada.
- `.agents/skills/tecnologias/forms/` — schema compartilhado form/Route
  Handler para o campo novo.
- `.agents/skills/projecao-financeira/` — consumidora da fórmula (RF05),
  não implementada nesta spec.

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
