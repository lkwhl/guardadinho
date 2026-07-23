# Spec 016 — Gerenciar e excluir projeções em massa

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia.

| Campo | Valor |
|-------|-------|
| ID | 016 |
| Slug | `gerenciar-exclusao-projecoes` |
| Status | Concluída |
| Criada em | 2026-07-23 |
| Atualizada em | 2026-07-23 |
| Responsável | Lucas Kuhl |

## Objetivo

Hoje só é possível excluir uma transação projetada por vez, dentro da tela de
Transações de um único mês. Quando o usuário quer limpar várias projeções de uma
vez (ex.: antes de regenerar tudo do zero após mudar várias regras/dívidas), precisa
repetir a exclusão mês a mês, transação por transação. Esta feature adiciona uma
lista cross-mês com seleção múltipla, permitindo excluir várias projeções — ou
todas — numa única ação.

## Contexto

`excluirTransacaoGerada` ([transacoes.ts:93](src/lib/actions/transacoes.ts#L93),
spec 005) já restringe a exclusão a transações com `origem = 'gerado'` e
`pago = false` (RF12/RF13 do PRD) — essas mesmas regras de segurança valem para a
exclusão em massa desta spec. A tela de Transações
([page.tsx](src/app/(dashboard)/transacoes/page.tsx)) é organizada por mês; não
existe hoje nenhuma visão que liste projeções de vários meses ao mesmo tempo.
Diferente das specs 013/014 (que precisaram de função RPC para garantir
atomicidade entre efeitos colaterais diferentes por linha), uma exclusão em massa
aqui é uma única instrução `DELETE ... WHERE id = ANY(ids)`, atômica por natureza no
Postgres — não há necessidade de função RPC nesta spec.

## Escopo

**Dentro do escopo**
- Uma ação na tela de Transações que abre um modal listando todas as transações
  elegíveis: `origem = 'gerado'`, `pago = false`, `mes_referencia >= mês atual`,
  de qualquer mês, tipo (receita ou despesa) e origem (regra recorrente, dívida,
  fonte de renda ou cenário).
- Cada linha da lista exibe data, categoria, tipo, origem e valor, com uma caixa
  de seleção.
- Uma opção "selecionar todas" que marca/desmarca todas as linhas da lista de uma
  vez — cobre tanto o caso de "apagar tudo" (selecionar todas + excluir) quanto a
  seleção granular.
- Confirmação antes de excluir, mostrando quantas transações serão afetadas.
- Exclusão das transações selecionadas em uma única operação.
- Atualização automática da tela de Transações e do dashboard após a exclusão
  (sem reload manual).

**Fora do escopo**
- Excluir transações pagas (`pago = true`) ou com `mes_referencia` anterior ao mês
  atual — nunca elegíveis, mesmo dentro da lista.
- Excluir transações de origem manual (`origem = 'manual'`).
- Mudanças no botão de exclusão individual já existente na tabela por mês
  (`TransacoesTable`) — continua existindo, sem alteração.
- Filtros adicionais na lista (por fonte, categoria, intervalo de meses) — a lista
  mostra todas as elegíveis de uma vez, sem filtro, mantendo o escopo simples.

## Histórias de usuário

- **HU01** — Como usuário, quero ver todas as minhas projeções futuras (de
  qualquer mês) numa lista só, para escolher quais excluir sem trocar de mês
  repetidamente.
- **HU02** — Como usuário, quero marcar várias projeções de uma vez (ou todas) e
  excluí-las numa única ação, para limpar rapidamente projeções que não fazem
  mais sentido.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário autenticado (único usuário da V1) | Abre a lista, seleciona e exclui projeções |

## Requisitos Funcionais (EARS)

- **RF01** (HU01) — O sistema DEVE oferecer, na tela de Transações, uma ação que
  abre uma lista com todas as `transactions` de `origem = 'gerado'`,
  `pago = false` e `mes_referencia >= mês atual`, de qualquer mês e tipo. _(ubíquo)_
- **RF02** (HU01) — Cada linha da lista DEVE exibir data, categoria, tipo, origem
  (nome da regra/dívida/fonte de renda, ou "Cenário" quando não houver fonte) e
  valor, com uma caixa de seleção. _(ubíquo)_
- **RF03** (HU02) — O sistema DEVE oferecer uma opção "selecionar todas" que
  marca ou desmarca todas as linhas da lista de uma vez. _(ubíquo)_
- **RF04** (HU02) — QUANDO o usuário selecionar uma ou mais linhas e solicitar a
  exclusão, o sistema DEVE exibir uma confirmação informando quantas transações
  serão excluídas antes de aplicar. _(evento)_
- **RF05** (HU02) — QUANDO o usuário confirmar a exclusão, o sistema DEVE excluir
  todas as transações selecionadas em uma única operação. _(evento)_
- **RF06** (HU02) — SE alguma transação enviada para exclusão não tiver
  `origem = 'gerado'` ou tiver `pago = true`, ENTÃO o sistema NÃO DEVE excluí-la,
  mesmo que seu id tenha sido enviado na requisição. _(indesejado)_
- **RF07** (HU02) — O sistema NÃO DEVE excluir nenhuma transação com
  `mes_referencia` anterior ao mês atual. _(ubíquo)_
- **RF08** (HU01) — QUANDO a exclusão for concluída, o sistema DEVE atualizar a
  lista, a tela de Transações e os dados do dashboard, refletindo a remoção sem
  exigir reload manual. _(evento)_

## Requisitos Não-Funcionais

- Herda RNF01-05 do PRD — sem alvo novo de performance, dado o volume baixo de
  uso pessoal (RNF01).
- **RNF-A** — A exclusão em massa DEVE ser executada como uma única instrução SQL
  (`DELETE ... WHERE id = ANY(ids)`), sem necessidade de função RPC — diferente
  das specs 013/014, não há efeito colateral por linha que exija atomicidade
  multi-statement.

## Design técnico

Novo componente de dialog (`GerenciarProjecoesDialog`) acessível por um botão na
tela de Transações, ao lado de "Gerar projeção". Ao abrir, busca a lista completa
de transações elegíveis (RF01) via um novo endpoint de leitura; cada linha tem
checkbox (RF02), mais um checkbox de cabeçalho "selecionar todas" (RF03). Ao
confirmar a exclusão (RF04), envia os ids selecionados a um novo endpoint de
exclusão em massa, que roda uma única instrução `DELETE` filtrando novamente por
`origem = 'gerado'`, `pago = false` e `mes_referencia >= mês atual` (RF06/RF07) —
proteção server-side independente do que o client selecionou, mesmo padrão de
"nunca confiar cegamente no client" já usado no projeto (skill `seguranca`).

Para resolver o nome de exibição da origem (RF02), a listagem faz join client-side
com as regras/dívidas/fontes de renda já carregadas via os hooks existentes
(`useRegras`, `useDividas`, `useFontesRenda`), mesmo padrão já usado em
`TransacoesTable`; quando `income_source_id`/`recurring_rule_id`/`divida_id` forem
todos nulos, a origem exibida é "Cenário".

Após sucesso, invalida as queries de `transacoes` e `projecao`/dashboard (RF08),
mesmo padrão de `invalidarTudo` já usado em `use-transacoes.ts`.

### Contratos (API / dados)

Nenhuma mudança de schema. Dois novos endpoints em `app/api/transacoes/`:

```
GET /api/transacoes/projecoes
  → Transacao[]  // origem='gerado', pago=false, mes_referencia >= mês atual, qualquer mês/tipo

DELETE /api/transacoes/projecoes
  body: { ids: string[] }
  → { excluidas: number }
```

### Integrações externas

Nenhuma — feature interna.

## Dependências

- Spec 005 (`transacoes-projecao-dashboard`) — regras de exclusão originais
  (RF12/RF13 do PRD, `excluirTransacaoGerada`).
- Spec 013 (`materializacao-automatica-regras-dividas`) — interação relevante: se
  o usuário excluir todas as projeções, o horizonte materializado (`MAX(mes_referencia)`
  de `transactions` `gerado`) deixa de existir, e criar/reativar uma regra/dívida
  depois não materializa nada automaticamente (RF02 daquela spec) até o usuário
  rodar "Gerar projeção" manualmente de novo.
- Spec 014 (`edicao-massa-valor-receita-projecoes`) — precedente de UI para
  operação em lote sobre projeções (dialog com confirmação e contagem).

## Decisões técnicas (ADRs)

### ADR-A — Exclusão em massa via `DELETE` único, sem função RPC (atende: RNF-A, RF05)
- **Contexto:** as specs 013/014 precisaram de função RPC porque cada linha
  afetada tinha um cálculo diferente (materialização, recálculo de valor
  líquido); a exclusão em massa não tem esse problema — é a mesma condição
  (`origem='gerado' AND pago=false AND id = ANY(ids)`) aplicada a todas as linhas
  de uma vez.
- **Decisão:** implementar como uma única instrução `DELETE` no Route Handler,
  via client Supabase normal, sem função RPC.
- **Motivo:** uma instrução SQL única já é atômica no Postgres; introduzir uma
  função RPC aqui seria complexidade não justificada (gate de simplicidade).
- **Consequências:** nenhuma ação manual no Supabase é necessária para esta spec
  (diferente das specs 013/014).

### ADR-B — Proteção server-side reaplica os filtros, ignorando o que o client mandou (atende: RF06, RF07)
- **Contexto:** o client envia uma lista de ids selecionados pelo usuário; era
  preciso decidir se o servidor confia nessa lista ou revalida.
- **Decisão:** o endpoint de exclusão sempre reaplica `origem='gerado'`,
  `pago=false` e `mes_referencia >= mês atual` no próprio `DELETE`, além de
  filtrar pelos ids recebidos — nunca confia que o client só enviou ids válidos.
- **Motivo:** mesmo princípio já aplicado em toda mutation do projeto (skill
  `seguranca`): o servidor nunca confia cegamente no client.
- **Consequências:** se o client enviar um id inválido (já pago, por exemplo), a
  exclusão simplesmente ignora esse id sem erro — `excluidas` no retorno reflete
  só o que de fato foi apagado.

## Riscos e trade-offs

- Excluir todas as projeções remove também o horizonte que a materialização
  automática (spec 013) usa como referência → mitigação: comportamento já aceito
  na spec 013 (RF02 dela: sem horizonte, sem materialização automática); o
  usuário precisa rodar "Gerar projeção" manualmente depois de uma limpeza total.
- Ação destrutiva em lote sem filtro fino (sem seleção por fonte/intervalo) →
  mitigação: confirmação obrigatória com contagem (RF04) antes de aplicar.

## Critérios de aceitação

- [ ] (RF01) A lista DEVE exibir todas as transações `gerado`/`pago=false` com
      `mes_referencia >= mês atual`, de qualquer mês e tipo.
- [ ] (RF02) Cada linha DEVE mostrar data, categoria, tipo, origem e valor, com
      checkbox.
- [ ] (RF03) "Selecionar todas" DEVE marcar/desmarcar todas as linhas de uma vez.
- [ ] (RF04) Solicitar a exclusão DEVE mostrar a contagem de selecionadas antes
      de confirmar.
- [ ] (RF05) Confirmar DEVE excluir todas as selecionadas numa única operação.
- [ ] (RF06) Uma transação paga ou de origem manual enviada para exclusão NÃO
      DEVE ser excluída, mesmo que seu id seja enviado.
- [ ] (RF07) Nenhuma transação de mês anterior ao atual DEVE ser excluída.
- [ ] (RF08) Após excluir, a tela de Transações e o dashboard DEVEM refletir a
      remoção sem reload manual.

## Plano de implementação

1. Criar `GET /api/transacoes/projecoes` (lista todas as elegíveis) e
   `DELETE /api/transacoes/projecoes` (exclusão em massa com filtros
   server-side).
2. Criar a action correspondente em `lib/actions/transacoes.ts` (ou arquivo
   dedicado) reaproveitando as mesmas condições de `excluirTransacaoGerada`.
3. Criar `GerenciarProjecoesDialog` com tabela de seleção (checkbox por linha +
   "selecionar todas"), resolvendo nomes de origem via os hooks já existentes.
4. Adicionar o botão de abertura do dialog na tela de Transações.
5. Invalidar `transacoes`/`projecao` após sucesso (RF08).
6. Validação manual (lint + typecheck, sem testes automatizados nesta fase):
   selecionar algumas, selecionar todas, confirmar contagem, e verificar que
   pagas/meses passados nunca aparecem na lista nem são afetadas.

## Skills relacionadas

- `.agents/skills/seguranca/` — proteção server-side reaplicando os filtros de
  exclusão (ADR-B), nunca confiando só na seleção do client.
- `.agents/skills/arquitetura/` — mutation via Route Handler, mesmo padrão do
  restante do projeto.
- `.agents/skills/tecnologias/tanstack/` — invalidação de queries após a
  exclusão (RF08), mesmo padrão de `use-transacoes.ts`.
- `.agents/skills/convencoes/` — nomenclatura do novo dialog e rota
  `/api/transacoes/projecoes`.

## Checklist de autorrevisão da spec

- [x] Nenhum marcador `[NECESSITA CLARIFICAÇÃO]` pendente.
- [x] Todo RF é observável, testável e usa um padrão EARS.
- [x] Todo RF rastreia a uma história de usuário; todo critério rastreia a um RF.
- [x] "Fora do escopo" está preenchido.
- [x] RNF são mensuráveis (sem termos vagos).
- [x] Critérios de aceitação são verificáveis.
- [x] Toda ADR tem motivo e alternativas descartadas.
- [x] A spec não contém código de produção (descreve o quê/porquê, não o como).
- [x] Sem complexidade não justificada (sem função RPC, sem filtros extras não
      pedidos).
