# Spec 012 — Fontes de renda com valor líquido direto (CLT/Outro)

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia.

| Campo | Valor |
|-------|-------|
| ID | 012 |
| Slug | `fontes-renda-clt-outros` |
| Status | Concluída |
| Criada em | 2026-07-23 |
| Atualizada em | 2026-07-23 |
| Responsável | Lucas Kuhl |

## Objetivo

O usuário PJ do Guardadinho também recebe renda de fontes que não são nota fiscal
(ex.: CLT, outras rendas fixas) — nessas fontes não existe carga tributária a aplicar
sobre um valor bruto (RF04 do PRD): o valor que ele recebe **já é líquido**. Esta
feature permite cadastrar fontes de renda desse tipo informando diretamente o valor
líquido, sem depender de `pj_tax_config` (que continua existindo só para nota fiscal).

## Contexto

Hoje `income_sources.tipo` aceita `nota_fiscal` e `outro` (spec 003), mas **todas** as
fontes passam pelo mesmo cálculo de renda líquida (Simples Nacional + INSS sobre
pró-labore, `calcular-receita-liquida.ts`), aplicado tanto na materialização da
projeção (`materializar-projecao.ts`) quanto na confirmação de pagamento
(`transacoes.ts`, `marcarComoPaga`). Ou seja, o tipo `outro` já existe no schema mas
hoje é tributado exatamente como `nota_fiscal` — não há, na prática, um caminho para
renda que já chega líquida. Esta spec introduz esse caminho, adicionando o tipo `clt`
e mudando o comportamento de `outro` para o mesmo modelo de líquido direto.

## Escopo

**Dentro do escopo**
- Novo valor `clt` no enum `income_sources.tipo` (ficando `nota_fiscal` | `outro` | `clt`).
- Mudança de comportamento do tipo `outro` (existente): passa a ser líquido direto,
  igual a `clt` — deixa de usar `pj_tax_config`.
- Novo campo `valor_liquido` em `income_sources`, informado manualmente, usado só por
  `clt`/`outro`.
- Restrição de `tipo_valor` a `fixo` para fontes `clt`/`outro` (sem estimativa por
  média histórica para esses tipos nesta spec).
- Materialização de projeção (RF02/RF03 do PRD) gerando `transactions` para fontes
  `clt`/`outro` sem consultar `pj_tax_config` e sem bloquear/avisar por ausência de
  vigência tributária.
- Cenário de simulação de projeção (`POST /api/projecao`, ADR-017 do PRD) ganhando a
  opção de simular renda `clt`/`outro` (valor líquido direto), além da já existente
  simulação estilo nota fiscal.
- Confirmação de pagamento (`marcarComoPaga`) de transações `clt`/`outro` aceitando
  valor bruto e valor líquido informados manualmente, sem recálculo tributário.
- Comportamento do tipo `nota_fiscal` permanece 100% inalterado.

**Fora do escopo**
- Estimativa por média histórica (`tipo_valor = variavel`) para fontes `clt`/`outro` —
  fica para uma spec futura, se necessário.
- Qualquer cálculo automático de imposto de renda/INSS sobre CLT (o valor líquido é
  sempre informado manualmente pelo usuário, nunca calculado pelo sistema).
- Migração de dados existentes — não há hoje nenhuma fonte de renda cadastrada do
  tipo `outro` em produção.
- Mudança em `pj_tax_config` (tela de configuração tributária) — continua existindo
  só para `nota_fiscal`, sem exigir nenhuma entrada relacionada a `clt`/`outro`.
- Mudança em como `nota_fiscal` é tributado.

## Histórias de usuário

- **HU01** — Como usuário, quero cadastrar uma fonte de renda do tipo CLT ou Outro
  informando diretamente o valor líquido que recebo, para que a projeção reflita
  minha renda real sem exigir que eu calcule ou informe uma carga tributária que não
  existe para esse tipo de renda.
- **HU02** — Como usuário, quero simular um cenário de renda líquida direta (CLT/Outro)
  ao gerar uma projeção, para avaliar hipóteses de renda sem precisar cadastrar uma
  fonte de renda permanente.
- **HU03** — Como usuário, quero confirmar o pagamento de uma transação gerada por uma
  fonte CLT/Outro informando os valores reais recebidos (bruto e líquido), para manter
  meu histórico financeiro correto sem que o sistema tente recalcular um imposto que
  não se aplica a essa renda.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário autenticado (único usuário da V1, PJ) | Cadastra fontes de renda `clt`/`outro`, gera projeção (com ou sem cenário) e confirma pagamentos |

## Requisitos Funcionais (EARS)

- **RF01** (HU01) — O sistema DEVE permitir que `income_sources.tipo` seja `nota_fiscal`,
  `outro` ou `clt`. _(ubíquo)_
- **RF02** (HU01) — QUANDO o usuário cadastrar ou editar uma fonte de renda com
  `tipo` igual a `outro` ou `clt`, o sistema DEVE exigir `valor_bruto` e `valor_liquido`,
  ambos maiores que zero, e forçar `tipo_valor = fixo`. _(evento)_
- **RF03** (HU01) — SE o usuário tentar selecionar `tipo_valor = variavel` para uma
  fonte de renda com `tipo` igual a `outro` ou `clt`, ENTÃO o sistema DEVE recusar o
  cadastro/edição com mensagem explicando que esses tipos só aceitam valor fixo.
  _(indesejado)_
- **RF04** (HU01) — QUANDO o usuário cadastrar ou editar uma fonte de renda com
  `tipo = nota_fiscal`, o sistema DEVE manter o comportamento atual (sem exigir nem
  aceitar `valor_liquido` no cadastro da fonte). _(evento)_
- **RF05** (HU01) — QUANDO a materialização de projeção (RF02 do PRD) processar uma
  fonte de renda ativa com `tipo` igual a `outro` ou `clt`, o sistema DEVE gerar a
  `transaction` com `valor = valor_bruto` e `valor_liquido = valor_liquido` da fonte,
  sem consultar `pj_tax_config`. _(evento)_
- **RF06** (HU01) — SE não existir `pj_tax_config` vigente no mês materializado e a
  fonte de renda ativa for do tipo `outro` ou `clt`, ENTÃO o sistema NÃO DEVE bloquear
  nem emitir aviso para essa fonte (a ausência de vigência só afeta fontes
  `nota_fiscal`, comportamento já existente). _(indesejado)_
- **RF07** (HU02) — O sistema DEVE permitir que o cenário de simulação de projeção
  informe um `tipo` (`nota_fiscal` | `outro` | `clt`); quando omitido, o padrão DEVE
  ser `nota_fiscal` (comportamento atual preservado). _(ubíquo)_
- **RF08** (HU02) — QUANDO o cenário informar `tipo` igual a `outro` ou `clt`, o sistema
  DEVE exigir `valor_bruto` e `valor_liquido` no payload e gerar a `transaction` do
  cenário com esses valores diretamente, sem consultar `pj_tax_config`. _(evento)_
- **RF09** (HU03) — QUANDO o usuário confirmar o pagamento (`marcarComoPaga`) de uma
  transação de receita cuja origem (fonte de renda ou cenário) seja `outro` ou `clt`,
  o sistema DEVE aceitar `valor` e `valor_liquido` informados manualmente e persisti-los
  sem recalcular via `pj_tax_config`. _(evento)_
- **RF10** (HU03) — QUANDO o usuário confirmar o pagamento de uma transação de receita
  cuja origem seja `nota_fiscal` (ou uma transação de receita anterior a esta spec, sem
  origem registrada), o sistema DEVE manter o comportamento atual: recalcular
  `valor_liquido` a partir da `pj_tax_config` vigente no `mes_referencia`. _(evento)_

## Requisitos Não-Funcionais

- Herda RNF01-05 do PRD (`.spec/prd.md` → Requisitos Não-Funcionais) — sem alvo novo de
  performance, disponibilidade ou segurança: é uma extensão de CRUD e materialização já
  existentes, mesmo volume baixo de uso pessoal (RNF01).
- **RNF-A** — Toda validação de entrada nova (formulário de fonte de renda, cenário,
  confirmação de pagamento) DEVE usar zod, mesma camada única já usada no projeto
  (RNF02 do PRD).

## Design técnico

A mudança é uma extensão do modelo já existente de `income_sources`
(`tipo_valor: fixo | variavel`, ADR-012 do PRD) — não um mecanismo novo. O tipo da
fonte (`nota_fiscal` vs. `outro`/`clt`) passa a determinar **qual caminho de cálculo**
o `valor_liquido` de uma transação segue:

- `nota_fiscal`: mantém o caminho atual — `calcular-receita-liquida.ts` aplica
  `pj_tax_config` vigente no `mes_referencia` (RF04/RF05 do PRD, inalterado).
- `outro` / `clt`: caminho novo — o `valor_liquido` vem diretamente do cadastro da
  fonte (ou do cenário), sem nenhuma fórmula tributária.

Como transações de cenário têm `income_source_id = null` (ADR-017 do PRD), não é
possível descobrir o tipo de uma transação de receita só pela FK quando ela vem de
cenário. Por isso, `transactions` precisa registrar o tipo da origem (ver
ADR-C) no momento da materialização, para que `marcarComoPaga` saiba qual caminho de
cálculo usar sem precisar joinar `income_sources` (que pode nem existir, no caso de
cenário).

Pontos de código afetados (nível de arquitetura, sem detalhar implementação):
- `src/lib/schemas/fonte-renda.schema.ts` — enum `tipo`, campo `valor_liquido`,
  validação condicional por tipo.
- `src/components/fontes-renda/fonte-renda-form-dialog.tsx` — campo `valor_liquido`
  condicional, bloqueio de `variavel` para `outro`/`clt`.
- `src/lib/actions/materializar-projecao.ts` — branch por tipo de fonte/cenário ao
  decidir se chama `calcular-receita-liquida.ts` ou usa os valores diretos.
- `src/lib/schemas/projecao.schema.ts` e `gerar-projecao-dialog.tsx` — campo `tipo` e
  `valor_liquido` no cenário.
- `src/lib/actions/transacoes.ts` (`marcarComoPaga`) — branch por `fonte_tipo` da
  transação para decidir se recalcula ou aceita valores manuais.
- `src/lib/actions/calcular-receita-liquida.ts` — sem mudança (continua servindo só
  `nota_fiscal`).

### Contratos (API / dados)

**`income_sources`** (schema atual: spec 003/005) — novas colunas/regras:
- `valor_liquido` decimal, nullable — obrigatório (> 0) quando `tipo IN ('outro', 'clt')`;
  `null` quando `tipo = 'nota_fiscal'`.
- `tipo` passa a aceitar `'nota_fiscal' | 'outro' | 'clt'`.
- Regra de validação: `tipo_valor = 'fixo'` obrigatório quando `tipo IN ('outro', 'clt')`.

**`transactions`** (schema atual: spec 005/007/009) — nova coluna:
- `fonte_tipo` texto, nullable (`'nota_fiscal' | 'outro' | 'clt'`) — preenchida em toda
  `transaction` de `tipo = 'receita'` gerada a partir desta spec em diante (a partir de
  `income_source.tipo` ou `cenario.tipo`). Transações de receita anteriores a esta spec
  ficam com `fonte_tipo = null` e são tratadas como `nota_fiscal` por
  `marcarComoPaga` (único comportamento que existia até aqui).

**`POST /api/projecao`** (cenário, `MaterializarProjecaoInputSchema.cenario`):
```
// hoje
{ valor_bruto: number, categoria_id: string }

// proposto
{
  tipo?: "nota_fiscal" | "outro" | "clt";   // padrão: "nota_fiscal"
  valor_bruto: number;
  valor_liquido?: number;                     // obrigatório quando tipo != "nota_fiscal"
  categoria_id: string;
}
```

**Confirmação de pagamento** (`marcarComoPaga`):
```
// hoje
marcarComoPaga(id: string, valor?: number)

// proposto
marcarComoPaga(id: string, valor?: number, valorLiquido?: number)
// valorLiquido obrigatório quando a transação tem fonte_tipo != "nota_fiscal";
// ignorado (recalculado via pj_tax_config) quando fonte_tipo é "nota_fiscal" ou null.
```

### Integrações externas

Nenhuma — feature interna, sem serviço de terceiros.

## Dependências

- Spec 003 (`regras-fontes-tributos`) — schema original de `income_sources` e
  `pj_tax_config`.
- Spec 005 (`transacoes-projecao-dashboard`) — materialização, cenário (ADR-017),
  confirmação de pagamento.
- Spec 007 (`dashboard-maduro-projecao`) — coluna `valor_projetado` em `transactions`
  (fontes `outro`/`clt` mantêm esse campo `null`, mesmo padrão do ADR-028 do PRD, já
  que não há estimativa por média para elas nesta spec).

## Decisões técnicas (ADRs)

### ADR-A — `income_sources` ganha `valor_liquido`, obrigatório só fora de nota fiscal (atende: RF02, RF04)
- **Contexto:** fontes `outro`/`clt` recebem renda já líquida — não há bruto→líquido
  via percentual para elas.
- **Decisão:** nova coluna `valor_liquido` (nullable), obrigatória (> 0) quando
  `tipo != 'nota_fiscal'`; `ALTER TABLE` manual no Supabase, mesmo padrão de
  ADR-012/015/021 do PRD (sem migration automatizada nesta fase).
- **Motivo:** evita reaproveitar `valor_bruto` sozinho, que perderia a distinção entre
  quanto o usuário recebeu de fato (bruto, se aplicável) e quanto ficou líquido — os
  dois continuam existindo lado a lado para fontes `outro`/`clt` (decisão explícita do
  usuário nesta spec).
- **Consequências:** não há dado legado a migrar (não existe fonte `outro` cadastrada
  hoje); cadastros novos já nascem com a regra.

### ADR-B — `tipo_valor` restrito a `fixo` para `outro`/`clt` (atende: RF03)
- **Contexto:** a estimativa por média histórica (`variavel`, RF03 do PRD) foi
  desenhada para um único valor por transação (bruto); estendê-la para also estimar
  `valor_liquido` de forma independente não tem caso de uso definido ainda.
- **Decisão:** `outro`/`clt` só aceitam `tipo_valor = fixo` nesta spec.
- **Motivo:** decisão explícita do usuário — evita abrir um mecanismo de estimativa
  duplo (bruto e líquido) sem necessidade comprovada.
- **Consequências:** renda `outro`/`clt` variável mês a mês (ex.: horas extras CLT)
  exigiria o usuário editar o cadastro manualmente a cada mudança, ou uma spec futura
  revisitando esta decisão.

### ADR-C — `transactions` ganha `fonte_tipo` para registrar o método de cálculo (atende: RF09, RF10)
- **Contexto:** transações de cenário têm `income_source_id = null` (ADR-017 do PRD);
  sem uma FK, não há como `marcarComoPaga` saber se deve recalcular via
  `pj_tax_config` (nota fiscal) ou aceitar valores manuais (outro/clt) só olhando a
  transação.
- **Decisão:** nova coluna `fonte_tipo` (nullable) em `transactions`, preenchida na
  materialização a partir do tipo da fonte de renda ou do cenário. Transações de
  receita já existentes (antes desta spec) ficam `null` e são tratadas como
  `nota_fiscal` — único comportamento que existia até aqui.
- **Motivo:** evita duas fontes de verdade conflitantes e mantém `marcarComoPaga`
  decidindo sem precisar joinar `income_sources` (que pode não existir no caso de
  cenário).
- **Consequências:** mais uma coluna em `transactions`, que já cresceu em outras specs
  (`valor_projetado`, ADR-027 do PRD) — aceitável dado que resolve uma ambiguidade real
  de leitura.

### ADR-D — Cenário ganha `tipo`, espelhando `income_sources` (atende: RF07, RF08)
- **Contexto:** o cenário de simulação (ADR-017 do PRD) hoje só simula renda estilo
  nota fiscal.
- **Decisão:** `CenarioSchema` ganha `tipo` (padrão `nota_fiscal`); quando `outro`/`clt`,
  exige `valor_liquido` além de `valor_bruto`, sem tributação.
- **Motivo:** decisão explícita do usuário — permite simular hipóteses de renda CLT/Outro
  sem cadastrar uma fonte permanente, mesmo objetivo original do cenário (ADR-017).
- **Consequências:** o formulário de gerar projeção (`gerar-projecao-dialog.tsx`) ganha
  um campo a mais quando o cenário não for nota fiscal.

### ADR-E — `marcarComoPaga` aceita `valor_liquido` manual condicionado a `fonte_tipo` (atende: RF09, RF10)
- **Contexto:** confirmar pagamento de uma transação `outro`/`clt` não pode recalcular
  via `pj_tax_config` (não se aplica); o usuário precisa poder registrar o valor líquido
  real recebido.
- **Decisão:** `marcarComoPaga` ganha parâmetro opcional `valor_liquido`, obrigatório
  quando `fonte_tipo != 'nota_fiscal'` (ou `null`, tratado como nota fiscal por ADR-C).
- **Motivo:** decisão explícita do usuário — mantém o padrão de "só o valor é editável"
  (ADR-004/spec 005) estendido para incluir o valor líquido manual quando não há
  tributação a recalcular.
- **Consequências:** a UI de confirmar pagamento precisa exibir um campo a mais quando
  a transação for `outro`/`clt`.

## Riscos e trade-offs

- Renda `outro`/`clt` variável (ex.: horas extras) não é suportada por estimativa
  automática nesta spec → mitigação: usuário edita o valor fixo manualmente quando
  mudar; revisitar em spec futura se o caso de uso se confirmar recorrente (ADR-B).
- `fonte_tipo` nulo em transações antigas depende do fallback "trata como nota_fiscal"
  para não quebrar `marcarComoPaga` em dados pré-existentes → mitigação: é o único
  comportamento que existia antes desta spec, portanto o fallback é correto por
  definição, sem necessidade de backfill.

## Critérios de aceitação

- [ ] (RF01) O sistema DEVE aceitar `nota_fiscal`, `outro` e `clt` como `tipo` de
      `income_sources`.
- [ ] (RF02) QUANDO uma fonte de renda `outro`/`clt` for salva sem `valor_liquido` ou
      sem `valor_bruto`, o sistema DEVE recusar o cadastro com erro de validação.
- [ ] (RF03) SE o usuário selecionar `tipo_valor = variavel` para `outro`/`clt`, ENTÃO
      o sistema DEVE recusar com mensagem explicando a restrição.
- [ ] (RF04) QUANDO uma fonte `nota_fiscal` for salva, o sistema DEVE continuar sem
      exigir nem persistir `valor_liquido` nela.
- [ ] (RF05) QUANDO a projeção for materializada para uma fonte `outro`/`clt` ativa, a
      `transaction` gerada DEVE ter `valor_liquido` igual ao cadastrado na fonte, sem
      chamada a `pj_tax_config`.
- [ ] (RF06) QUANDO não houver `pj_tax_config` vigente no mês e existir fonte
      `outro`/`clt` ativa, a materialização NÃO DEVE gerar aviso nem pular essa fonte.
- [ ] (RF07) QUANDO o payload de cenário omitir `tipo`, o sistema DEVE tratá-lo como
      `nota_fiscal` (comportamento idêntico ao atual).
- [ ] (RF08) QUANDO o cenário informar `tipo` `outro`/`clt` sem `valor_liquido`, o
      sistema DEVE recusar a requisição com erro de validação.
- [ ] (RF09) QUANDO `marcarComoPaga` for chamado para uma transação com
      `fonte_tipo` `outro`/`clt` sem `valor_liquido`, o sistema DEVE recusar a
      confirmação com erro de validação.
- [ ] (RF10) QUANDO `marcarComoPaga` for chamado para uma transação `nota_fiscal` (ou
      `fonte_tipo` nulo), o sistema DEVE recalcular `valor_liquido` via
      `pj_tax_config` vigente no `mes_referencia`, ignorando qualquer `valor_liquido`
      recebido no payload.

## Plano de implementação

1. `ALTER TABLE` manual no Supabase: `income_sources.tipo` aceita `clt`;
   `income_sources.valor_liquido` (decimal, nullable); `transactions.fonte_tipo`
   (texto, nullable).
2. Atualizar `fonte-renda.schema.ts` (enum `tipo`, campo `valor_liquido`, validação
   condicional) e `fonte-renda-form-dialog.tsx` (campo condicional, bloqueio de
   `variavel`).
3. Atualizar `calcular-receita-liquida.ts`/chamadas para só rodar quando
   `tipo = nota_fiscal`; ajustar `materializar-projecao.ts` para o branch por tipo em
   fontes e no cenário (preenchendo `fonte_tipo` na transação gerada).
4. Atualizar `projecao.schema.ts` (`CenarioSchema` com `tipo`/`valor_liquido`) e
   `gerar-projecao-dialog.tsx` (campo condicional de cenário).
5. Atualizar `transacoes.ts` (`marcarComoPaga`) para branch por `fonte_tipo` e aceitar
   `valor_liquido` manual; atualizar a UI de confirmação de pagamento
   (`transacoes-table.tsx` ou dialog correspondente) para exibir o campo quando
   aplicável.
6. Validação manual (lint + typecheck, sem testes automatizados nesta fase, conforme
   Restrições do PRD): cadastrar fonte `clt`, gerar projeção, confirmar pagamento, e
   comparar com o fluxo `nota_fiscal` inalterado.

## Skills relacionadas

- `.agents/skills/database/` — nova coluna em `income_sources`/`transactions`, `ALTER
  TABLE` manual sem migration automatizada.
- `.agents/skills/projecao-financeira/` — regra de negócio mais arriscada do projeto;
  o branch por tipo em `materializar-projecao.ts` e `marcarComoPaga` precisa de revisão
  cuidadosa (sem testes automatizados).
- `.agents/skills/tecnologias/forms/` — validação condicional por tipo em
  `fonte-renda.schema.ts` e `projecao.schema.ts` (react-hook-form + zod).
- `.agents/skills/convencoes/` — nomenclatura `snake_case`/português das novas colunas
  (`valor_liquido`, `fonte_tipo`).
- `.agents/skills/arquitetura/` — mutation via Route Handler (não Server Action),
  mantendo o padrão já usado por fontes de renda/transações.

## Checklist de autorrevisão da spec

- [x] Nenhum marcador `[NECESSITA CLARIFICAÇÃO]` pendente.
- [x] Todo RF é observável, testável e usa um padrão EARS.
- [x] Todo RF rastreia a uma história de usuário; todo critério rastreia a um RF.
- [x] "Fora do escopo" está preenchido.
- [x] RNF são mensuráveis (sem termos vagos) — herdados do PRD, sem alvo numérico novo
      justificado por não haver mudança de performance/segurança.
- [x] Critérios de aceitação são verificáveis.
- [x] Toda ADR tem motivo e alternativas descartadas.
- [x] A spec não contém código de produção (descreve o quê/porquê, não o como).
- [x] Sem complexidade não justificada (variável para outro/clt ficou fora do escopo
      por falta de caso de uso comprovado).
