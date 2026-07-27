# Spec 024 — Modos de recebimento de salário: carga tributária só para PJ (ME)

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia.

| Campo | Valor |
|-------|-------|
| ID | 024 |
| Slug | `modos-recebimento-salario` |
| Status | Concluída |
| Criada em | 2026-07-27 |
| Atualizada em | 2026-07-27 |
| Responsável | Lucas Kuhl |

## Objetivo

Hoje `income_sources.tipo` distingue `nota_fiscal` (com cálculo tributário via
`pj_tax_config`) de `outro`/`clt` (valor líquido informado manualmente), mas ainda
exige um `valor_bruto` manual redundante para `outro`/`clt`, e não existe uma opção
para renda de MEI. Esta feature reorganiza os modos de recebimento de salário para
que **carga tributária calculada só exista para PJ (ME)** (o atual `nota_fiscal`,
relabelado); MEI, CLT e Outros passam a ter **como único dado tributário o valor
líquido** — sem `valor_bruto` e sem `pj_tax_config` — dando ao usuário a opção MEI que
faltava e eliminando a coleta de um bruto que nunca foi usado para esses tipos.

## Contexto

O usuário do Guardadinho é PJ Microempresa/Simples Nacional (PRD, seção "Persona"),
mas já recebe hoje renda por mais de um canal: pró-labore/nota fiscal (tributado),
CLT e outras rendas fixas (spec 012 — `012-fontes-renda-clt-outros.md`). A spec 012
introduziu `outro`/`clt` como tipos de valor líquido direto, mas manteve — por
herança do schema original (spec 003) — a exigência de um `valor_bruto` manual
mesmo para esses tipos, que hoje não é usado em nenhum cálculo
(`materializar-projecao.ts` só lê `fonte.valor_bruto` para tipos que não são
`nota_fiscal` como o próprio "valor" da transação, nunca para tributar). Falta ainda
uma opção para renda de MEI, regime tributário distinto do Simples Nacional PJ (ME)
que hoje não tem onde ser cadastrado sem forçar um enquadramento incorreto em
`outro`.

## Escopo

**Dentro do escopo**
- Relabel da opção de tipo hoje chamada "Nota fiscal" para **"PJ (ME)"** na UI,
  mantendo o valor interno do enum (`nota_fiscal`) inalterado no banco — sem
  migração de dados.
- Novo valor `mei` no enum `income_sources.tipo` (e no enum companheiro
  `transactions.fonte_tipo`), ficando `nota_fiscal | mei | outro | clt`.
- MEI segue o modelo de valor líquido direto (sem `pj_tax_config`), como CLT/Outros,
  mas **aceita `tipo_valor = variavel`** — diferente de CLT/Outros, que continuam
  restritos a `fixo` (ADR-053 do PRD, inalterado para eles).
- Remoção da coleta de `valor_bruto` para MEI, CLT e Outros no cadastro de fonte de
  renda — `valor_bruto` passa a ser exclusivo de PJ (ME) (`nota_fiscal`).
- Estimativa de projeção para fonte MEI variável: quando não houver histórico
  suficiente para média, mesma regra de aviso/pulo já usada por fontes variáveis
  (RF03 do PRD); quando houver, a média é calculada sobre o `valor_liquido` das
  últimas transações reais confirmadas dessa fonte — não sobre um bruto tributado.
- Materialização de transações para MEI/CLT/Outros gravando `valor` (coluna "bruto"
  da transação) igual a `valor_liquido`, já que não existe mais um bruto distinto
  para esses tipos.
- Atualização das 3 telas que hoje oferecem `nota_fiscal | outro | clt` como opção de
  tipo, para incluir MEI e refletir a remoção de `valor_bruto` fora de PJ (ME):
  formulário de fonte de renda, cenário de simulação de projeção
  (`gerar-projecao-dialog`) e edição em massa de receita.
- Rótulo do tipo "Outro" passa a "Outros" (plural) nas telas afetadas.

**Fora do escopo**
- Qualquer cálculo automático de imposto/DAS sobre MEI — o valor líquido continua
  sempre informado manualmente pelo usuário, nunca calculado pelo sistema (mesmo
  princípio do ADR-052 do PRD para CLT/Outro).
- Alerta ou acompanhamento do teto de faturamento anual do MEI.
- Migração de fontes de renda já cadastradas para o tipo MEI — nenhuma linha
  existente muda de tipo automaticamente.
- Qualquer indicador de carga tributária no dashboard (o indicador equivalente já
  foi removido pelo ADR-063 do PRD, sem substituto nesta spec).
- Mudança de comportamento do tipo PJ (ME)/`nota_fiscal`: continua 100% inalterado
  (valor bruto + cálculo via `pj_tax_config`, com ou sem valor variável estimado por
  média histórica).

## Histórias de usuário

- **HU01** — Como usuário PJ (ME) com renda também de MEI, quero cadastrar uma fonte
  de renda MEI informando só o valor líquido que recebo, para não ter que simular um
  cálculo tributário que não existe para o meu MEI.
- **HU02** — Como usuário com fonte de renda MEI de valor variável mês a mês, quero
  que a projeção estime o valor líquido esperado pela minha própria média histórica,
  para não precisar recadastrar o valor a cada mês.
- **HU03** — Como usuário com fontes CLT/Outros já cadastradas, quero deixar de
  informar um valor bruto que nunca foi usado em nenhum cálculo, para simplificar o
  cadastro sem perder nenhuma informação relevante.
- **HU04** — Como usuário, quero ver "PJ (ME)" em vez de "Nota fiscal" nas opções de
  tipo de fonte de renda, para que o rótulo reflita o regime tributário real da minha
  renda de nota fiscal.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário autenticado (dono das fontes de renda) | Cadastra, edita e materializa suas próprias fontes de renda (RLS por `user_id`, já coberto pela skill `seguranca`) |

## Requisitos Funcionais (EARS)

- **RF01** (HU04) — O sistema DEVE exibir o rótulo "PJ (ME)" para o tipo de fonte de
  renda hoje armazenado como `nota_fiscal`, em todas as telas que hoje exibem
  "Nota fiscal". _(ubíquo)_
- **RF02** (HU01) — O sistema DEVE aceitar `mei` como um valor válido de
  `income_sources.tipo`, ao lado de `nota_fiscal`, `outro` e `clt`. _(ubíquo)_
- **RF03** (HU01) — QUANDO o tipo da fonte de renda for `mei`, `outro` ou `clt`, o
  sistema DEVE exigir apenas `valor_liquido` (nunca `valor_bruto`) para fontes de
  valor fixo. _(evento)_
- **RF04** (HU01) — SE o tipo da fonte de renda for `mei`, `outro` ou `clt`, ENTÃO o
  sistema DEVE rejeitar o cálculo de valor líquido via `pj_tax_config` — o valor
  líquido é sempre informado pelo usuário ou estimado por histórico (RF06), nunca
  calculado por percentual tributário. _(indesejado)_
- **RF05** (HU01) — O sistema DEVE restringir `tipo_valor = variavel` a fontes de
  renda dos tipos `nota_fiscal` e `mei`; fontes `outro`/`clt` continuam restritas a
  `tipo_valor = fixo`. _(ubíquo)_
- **RF06** (HU02) — QUANDO uma fonte de renda `mei` com `tipo_valor = variavel` for
  materializada em um mês sem valor fixo informado, o sistema DEVE estimar o valor
  líquido do mês pela média do `valor_liquido` das últimas transações reais
  confirmadas dessa fonte (mesmo tamanho de amostra hoje usado para outras
  estimativas por média, RF03 do PRD). _(evento)_
- **RF07** (HU02) — SE não houver histórico de transações reais confirmadas
  suficiente para estimar uma fonte `mei` variável em um mês, ENTÃO o sistema DEVE
  pular a geração dessa receita no mês e registrar um aviso, sem bloquear a
  materialização das demais linhas. _(indesejado)_
- **RF08** (HU03) — QUANDO uma transação for gerada a partir de fonte de renda
  `mei`, `outro` ou `clt`, o sistema DEVE gravar o valor da transação (coluna hoje
  interpretada como "bruto") igual ao `valor_liquido` dessa transação. _(evento)_
- **RF09** (HU01) — O sistema DEVE renomear o rótulo do tipo `outro` de "Outro" para
  "Outros" em toda tela que hoje exibe esse rótulo. _(ubíquo)_

## Requisitos Não-Funcionais

- **RNF01** — Herda as RNF de performance/disponibilidade já definidas para CRUD de
  `income_sources` no PRD (spec 003) — sem meta numérica nova, mudança é só de regra
  de validação e enum, sem novo endpoint.
- **RNF02** — A restrição de `tipo` e `tipo_valor` (RF03/RF05) DEVE ser validada tanto
  no schema Zod (client) quanto no Route Handler (server), conforme padrão da skill
  `seguranca` — nunca confiar só na validação client-side.

## Design técnico

Extensão pontual do modelo de dados e das regras já existentes desde a spec 012, sem
novo endpoint:

- **Schema (`fonte-renda.schema.ts`)**: `tipo` passa de
  `enum(["nota_fiscal", "outro", "clt"])` para
  `enum(["nota_fiscal", "mei", "outro", "clt"])`. Os `refine` que hoje testam
  `tipo === "nota_fiscal"` para decidir obrigatoriedade de `valor_bruto`/
  `valor_liquido` passam a testar um conjunto (`tipo === "nota_fiscal"` continua
  sendo o único caminho de bruto+tributação; os demais três exigem só
  `valor_liquido`). O `refine` de `tipo_valor` passa a permitir `variavel` quando
  `tipo` for `nota_fiscal` OU `mei`.
- **`materializar-projecao.ts`**: o branch que hoje decide `valorLiquido` por
  `fonte.tipo === "nota_fiscal"` continua igual (único caminho com
  `calcularReceitaLiquida`). O branch `else` (hoje usado por `outro`/`clt`) passa a
  também cobrir `mei`; dentro dele, quando `fonte.tipo_valor === "variavel"` (hoje só
  possível para `nota_fiscal`, agora também para `mei`), a estimativa usa a média do
  `valor_liquido` do histórico real em vez da média do `valor` bruto. O `valor`
  gravado na transação para os três tipos não-tributados passa a ser igual ao
  `valor_liquido` resultante (RF08), em vez de vir de `fonte.valor_bruto` (campo que
  deixa de existir para esses tipos).
- **`transacao.schema.ts` / `fonte-renda.schema.ts` (tipos derivados)**:
  `fonte_tipo` e `tipo` passam a incluir `"mei"` no union.
- **UI**: `fonte-renda-form-dialog.tsx`, `fontes-renda-table.tsx`,
  `gerar-projecao-dialog.tsx` e `editar-receita-em-massa-dialog.tsx` atualizam o mapa
  `TIPO_LABEL` para `{ nota_fiscal: "PJ (ME)", mei: "MEI", clt: "CLT", outro:
  "Outros" }` e a condição `permiteVariavel`/`exigeValorLiquido`/campo de
  `valor_bruto` passa de `tipo === "nota_fiscal"` para `tipo === "nota_fiscal" ||
  tipo === "mei"` (variável) e `tipo !== "nota_fiscal"` (exige só líquido,
  inalterado) respectivamente — o campo `valor_bruto` do formulário só aparece
  quando `tipo === "nota_fiscal"`.
- **Confirmação de pagamento (`confirmar-pagamento-dialog.tsx`)**: nenhuma mudança —
  a condição já existente `fonte_tipo !== "nota_fiscal"` já cobre `mei`
  automaticamente.

### Contratos (API / dados)

- `income_sources.tipo`: `check` constraint estendida para
  `nota_fiscal | mei | outro | clt`.
- `income_sources.valor_bruto`: continua `nullable`; passa a ser preenchido **apenas**
  quando `tipo = 'nota_fiscal'` (aplicação valida; constraint de banco opcional, a
  critério da skill `database`).
- `transactions.fonte_tipo`: `check` constraint estendida para incluir `'mei'`.
- Nenhum novo Route Handler — reaproveita `POST/PATCH /api/fontes-renda`,
  `POST /api/projecao` (cenário) e `PATCH /api/transacoes/[id]/pagar` existentes.

### Integrações externas

Nenhuma.

## Dependências

- Spec 003 (`003-regras-fontes-tributos.md`) — define `income_sources.tipo` e
  `pj_tax_config` originais.
- Spec 012 (`012-fontes-renda-clt-outros.md`) — introduz o padrão de valor líquido
  direto para `outro`/`clt`, que esta spec estende para `mei` e simplifica
  removendo `valor_bruto` de todos os três.
- Spec 014 (`014-edicao-massa-valor-receita-projecoes.md`) — tela de edição em massa
  de receita que também precisa refletir o novo tipo e a remoção de `valor_bruto`.

## Decisões técnicas (ADRs)

### ADR-001 — Relabel de "Nota fiscal" para "PJ (ME)" sem renomear o valor do enum (atende: RF01)
- **Contexto:** o rótulo "Nota fiscal" não deixa claro que se trata do regime PJ
  Microempresa/Simples Nacional, mas o valor interno `nota_fiscal` já é usado em
  várias camadas (schema, `fonte_tipo` de transações, lógica de materialização).
- **Decisão:** mudar apenas o texto exibido na UI para "PJ (ME)"; manter
  `nota_fiscal` como valor interno do enum em `income_sources.tipo` e
  `transactions.fonte_tipo`.
- **Motivo:** decisão explícita do usuário — renomear o valor do enum exigiria
  migração de dados e atualização de constraints sem nenhum ganho funcional, já que
  o valor interno nunca é exposto diretamente ao usuário fora dos rótulos mapeados.
- **Consequências:** todo texto de UI que usa `TIPO_LABEL["nota_fiscal"]` precisa ser
  atualizado; código e nomes de coluna continuam usando `nota_fiscal` como
  identificador técnico, o que pode soar como debt semântico menor, aceito pelo
  usuário.

### ADR-002 — MEI aceita valor variável, diferente de CLT/Outros (atende: RF05, RF06)
- **Contexto:** CLT/Outros (spec 012, ADR-053 do PRD) foram restritos a
  `tipo_valor = fixo` porque representam salário/renda fixa mensal. MEI, por outro
  lado, pode ter faturamento variável mês a mês (ex.: prestação de serviço avulsa),
  mesmo sem tributação calculada.
- **Decisão:** `mei` é adicionado ao mesmo grupo de `nota_fiscal` para fins de
  `tipo_valor = variavel`; `outro`/`clt` continuam restritos a `fixo`, sem mudança.
- **Motivo:** decisão explícita do usuário — MEI variável é um caso de uso real
  identificado na clarificação desta spec, enquanto CLT/Outros seguem representando
  renda fixa por definição de produto.
- **Consequências:** a materialização precisa de um caminho de estimativa por média
  histórica que não existia para tipos não-tributados (ADR-003), aumentando
  levemente a complexidade do branch `else` em `materializar-projecao.ts`.

### ADR-003 — Estimativa de MEI variável usa média do valor líquido histórico, não do bruto (atende: RF06)
- **Contexto:** a estimativa por média já existente (`buscarUltimasTransacoesReais`)
  lê apenas a coluna `valor` (bruto) das últimas transações reais, pensada para
  fontes tributadas onde bruto→líquido é recalculado via `pj_tax_config`. MEI
  variável não tem esse cálculo.
- **Decisão:** para fontes `mei` com `tipo_valor = variavel`, a estimativa do mês
  usa a média do `valor_liquido` das últimas transações reais confirmadas, não a
  média do `valor` bruto.
- **Motivo:** decisão explícita do usuário — como não há `pj_tax_config` para MEI, a
  única grandeza que faz sentido projetar é o líquido histórico realmente recebido.
- **Consequências:** a função de busca de histórico precisa também retornar
  `valor_liquido` (hoje só retorna `valor`), o que é uma extensão aditiva sem
  impacto nas demais chamadas (regras recorrentes, nota fiscal).

### ADR-004 — `valor_bruto` exclusivo de PJ (ME); MEI/CLT/Outros só têm `valor_liquido` (atende: RF03, RF08)
- **Contexto:** o cadastro de fonte de renda hoje exige `valor_bruto` para **qualquer**
  tipo de valor fixo, inclusive `outro`/`clt`, mas nenhum cálculo em
  `materializar-projecao.ts` ou `marcarComoPaga` usa esse bruto para tipos
  não-tributados — é um campo coletado sem propósito, herdado do schema anterior à
  spec 012.
- **Decisão:** `valor_bruto` passa a ser exigido/exibido apenas quando
  `tipo = 'nota_fiscal'`. Para `mei`/`outro`/`clt`, o cadastro pede só
  `valor_liquido`; ao gerar a transação, `transactions.valor` recebe o mesmo valor de
  `valor_liquido` para esses três tipos.
- **Motivo:** decisão explícita do usuário, alinhada ao objetivo original da spec 012
  ("o valor que ele recebe já é líquido") — o bruto nunca foi usado nesses casos e
  só duplicava a entrada de dados do usuário.
- **Consequências:** a tela de transações mostrará o mesmo número nas colunas
  "Valor" e "Valor líquido" para receitas MEI/CLT/Outros — comportamento aceito
  explicitamente pelo usuário nesta clarificação. Somatórios de saldo que já usam o
  padrão `valor_liquido ?? valor` (`queries/projecao.ts`) continuam corretos sem
  mudança, pois os dois campos passam a ser idênticos para esses tipos.

## Riscos e trade-offs

- **Risco:** sem testes automatizados (Restrição do PRD), a extensão do branch de
  estimativa por média em `materializar-projecao.ts` (ADR-003) é a parte mais
  arriscada de sair errado silenciosamente — mesma classe de risco já registrada no
  PRD para a lógica de projeção. → **Mitigação:** revisar manualmente o cálculo com
  um cenário MEI variável real antes de fechar a spec como concluída, seguindo a
  skill `projecao-financeira`.
- **Risco:** usuários que já editam fontes `outro`/`clt` existentes com
  `valor_bruto` preenchido verão esse campo desaparecer do formulário na próxima
  edição. → **Mitigação:** nenhuma migração é necessária porque o valor antigo de
  `valor_bruto` simplesmente para de ser lido/exibido; não há perda de dado
  visível ao usuário nas colunas que importam (`valor_liquido`).
- **Trade-off:** manter `nota_fiscal` como identificador técnico enquanto a UI mostra
  "PJ (ME)" (ADR-001) cria uma pequena divergência entre nome de código e nome de
  produto — aceita para evitar migração sem ganho funcional.

## Critérios de aceitação

- [ ] (RF01) O sistema DEVE exibir "PJ (ME)" em vez de "Nota fiscal" no formulário de
      fonte de renda, na tabela de fontes de renda, no cenário de simulação de
      projeção e na edição em massa de receita.
- [ ] (RF02) O sistema DEVE permitir criar uma fonte de renda com `tipo = 'mei'` sem
      erro de validação.
- [ ] (RF03) QUANDO o tipo for `mei`, `outro` ou `clt` e `tipo_valor = 'fixo'`, o
      sistema DEVE aceitar o cadastro só com `valor_liquido` preenchido, sem exigir
      `valor_bruto`.
- [ ] (RF04) SE o usuário tentar informar `valor_bruto` para uma fonte `mei`,
      `outro` ou `clt`, ENTÃO o sistema DEVE ignorar/rejeitar esse campo (não
      persistir cálculo tributário para esses tipos).
- [ ] (RF05) O sistema DEVE bloquear `tipo_valor = 'variavel'` para fontes `outro`/
      `clt`, e permitir para `nota_fiscal`/`mei`.
- [ ] (RF06) QUANDO uma fonte `mei` variável com histórico de transações reais
      confirmadas for materializada, o sistema DEVE gerar a receita do mês com
      `valor_liquido` igual à média do `valor_liquido` histórico.
- [ ] (RF07) SE uma fonte `mei` variável não tiver histórico suficiente no mês, ENTÃO
      o sistema DEVE pular a geração dessa receita e registrar aviso, sem falhar a
      materialização das demais linhas.
- [ ] (RF08) QUANDO uma transação for gerada para fonte `mei`/`outro`/`clt`, o
      sistema DEVE gravar `valor` igual a `valor_liquido` nessa transação.
- [ ] (RF09) O sistema DEVE exibir "Outros" em vez de "Outro" em toda tela afetada.
- [ ] Nenhuma fonte de renda existente muda de tipo ou perde seu `valor_liquido`
      após a migração de schema.
- [ ] O comportamento de PJ (ME)/`nota_fiscal` (bruto + `pj_tax_config`, fixo ou
      variável) permanece idêntico ao anterior a esta spec.

## Plano de implementação

1. Estender o enum `income_sources.tipo` e `transactions.fonte_tipo` para incluir
   `mei` (migration Supabase, skill `database`).
2. Atualizar `fonte-renda.schema.ts` e `transacao.schema.ts`: novo valor no union de
   `tipo`/`fonte_tipo`; `refine` de `valor_bruto`/`valor_liquido` restrito a
   `nota_fiscal`; `refine` de `tipo_valor` permitindo `variavel` para
   `nota_fiscal`/`mei`.
3. Atualizar `materializar-projecao.ts`: estender `buscarUltimasTransacoesReais`
   (ou função equivalente) para também retornar `valor_liquido`; branch de fontes
   variáveis não-tributadas calculando média do líquido; gravação de `valor =
   valor_liquido` para `mei`/`outro`/`clt`.
4. Atualizar `TIPO_LABEL` (e labels equivalentes) em
   `fonte-renda-form-dialog.tsx`, `fontes-renda-table.tsx`,
   `gerar-projecao-dialog.tsx` e `editar-receita-em-massa-dialog.tsx` para `PJ (ME)
   | MEI | CLT | Outros`, e a lógica condicional de `valor_bruto`/`permiteVariavel`
   nesses componentes.
5. Revisar manualmente um cenário de MEI variável ponta a ponta (cadastro →
   materialização → confirmação de pagamento) antes de marcar a spec como
   concluída, dado o risco de projeção sem testes automatizados.

## Skills relacionadas

- `.agents/skills/projecao-financeira/` — regra de estimativa por média histórica e
  o novo caminho de cálculo de valor líquido sem `pj_tax_config` para MEI.
- `.agents/skills/database/` — extensão dos `check` constraints de `tipo`/
  `fonte_tipo` em `income_sources`/`transactions`.
- `.agents/skills/convencoes/` — nomenclatura dos novos rótulos ("PJ (ME)", "MEI",
  "Outros") em português, consistente com o restante do produto.
- `.agents/skills/tecnologias/forms/` — ajuste dos `refine` do Zod e da lógica
  condicional de campos no `react-hook-form` dos formulários afetados.

## Checklist de autorrevisão da spec

- [x] Nenhum marcador `[NECESSITA CLARIFICAÇÃO]` pendente.
- [x] Todo RF é observável, testável e usa um padrão EARS.
- [x] Todo RF rastreia a uma história de usuário; todo critério rastreia a um RF.
- [x] "Fora do escopo" está preenchido.
- [x] RNF são mensuráveis (sem termos vagos) ou herdados com referência explícita.
- [x] Critérios de aceitação são verificáveis.
- [x] Toda ADR tem motivo e alternativas descartadas.
- [x] A spec não contém código de produção (descreve o quê/porquê, não o como).
- [x] Sem complexidade não justificada (sem "pode vir a precisar").
