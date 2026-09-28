# Spec 031 — Quanto posso gastar por dia até o próximo salário

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia.

| Campo | Valor |
|-------|-------|
| ID | 031 |
| Slug | `gasto-diario-ate-salario` |
| Status | Concluída |
| Criada em | 2026-09-28 |
| Atualizada em | 2026-09-28 |
| Responsável | Usuário (dono do produto) |

## Objetivo

Responder "quanto posso gastar no dia a dia até o próximo salário?" — hoje e no
próximo ciclo — a partir da receita e das contas já cadastradas, sem o usuário
informar nada.

## Contexto

O app projeta receita e contas por mês, mas o usuário vive por ciclo de salário (dia
de recebimento, ex.: dia 10). `income_sources.dia_recebimento` já existe e as
`transactions` já carregam `data` (dia de recebimento/vencimento). Não há registro de
gasto avulso do dia a dia — o valor calculado é um **orçamento**, não um saldo bancário.

## Escopo

**Dentro do escopo**
- Tela `/dia-a-dia` (item de menu "Dia a dia").
- Ciclo atual: do último recebimento até o próximo (exclusivo), com valor disponível
  por dia sobre os dias restantes.
- Próximo ciclo: do próximo recebimento até o seguinte, com valor por dia sobre todos
  os dias do ciclo.
- Por ciclo: receita líquida, contas do ciclo, disponível, por dia e datas.

**Fora do escopo**
- Registrar gasto avulso / saldo bancário.
- Configurar o dia de salário fora da fonte de renda.

## Histórias de usuário

- **HU01** — Como usuário, quero saber quanto posso gastar por dia até o próximo dia
  de salário, para não estourar antes de receber.
- **HU02** — Como usuário, quero ver também o próximo ciclo, para me preparar.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário autenticado | Consulta a tela |

## Requisitos Funcionais (EARS)

- **RF01** (HU01) — O sistema DEVE derivar as datas de recebimento a partir do
  `dia_recebimento` das fontes de renda ativas: fim do ciclo atual = primeira data de
  recebimento posterior a hoje; início = última data igual ou anterior a hoje. _(ubíquo)_
- **RF02** (HU01) — O sistema DEVE calcular, por ciclo, receita líquida (transações de
  receita com `data` no ciclo, pagas ou projetadas) menos contas (transações de
  despesa com `data` no ciclo, pagas ou projetadas). _(ubíquo)_
- **RF03** (HU01) — O sistema DEVE exibir o disponível do ciclo atual dividido pelos
  dias restantes até o fim do ciclo (mínimo 1). _(ubíquo)_
- **RF04** (HU02) — O sistema DEVE exibir o disponível do próximo ciclo dividido pelo
  total de dias do ciclo. _(ubíquo)_
- **RF05** (HU01) — SE não houver fonte de renda ativa, ENTÃO o sistema DEVE exibir
  mensagem orientando a cadastrar uma. _(indesejado)_
- **RF06** (HU01) — SE o disponível for negativo, ENTÃO o sistema DEVE destacar o valor
  como alerta. _(indesejado)_

## Requisitos Não-Funcionais

- **RNF01** — Datas em `America/Sao_Paulo` (RNF03 do PRD); dia de recebimento clampado
  ao último dia do mês, como na materialização.
- **RNF02** — Uma única consulta a `transactions` cobrindo os dois ciclos.

## Design técnico

Query `calcularGastoDiario` em `lib/queries/`, endpoint `GET /api/dashboard/dia-a-dia`,
hook `useDiaADia`, página com dois cards (ciclo atual em destaque, próximo ciclo).

### Contratos (API / dados)

```
GET /api/dashboard/dia-a-dia →
{ hoje, ciclos: [{ rotulo: "atual" | "proximo", inicio, fim, dias, dias_restantes,
  receita, contas, disponivel, por_dia }] }
```

`fim` é exclusivo. 409 quando não há fonte ativa.

### Integrações externas

Nenhuma.

## Dependências

- Spec 003 (`dia_recebimento`), 005/013 (`transactions.data` materializada).

## Decisões técnicas (ADRs)

### ADR-001 — Disponível derivado da receita do ciclo, sem saldo informado (atende: RF02)
- **Contexto:** alternativas eram informar saldo bancário manualmente ou usar a
  reserva real acumulada.
- **Decisão:** receita do ciclo menos contas do ciclo, pagas ou projetadas.
- **Motivo:** decisão do usuário; zero input e coerente com a projeção. Saldo manual
  exigiria tabela nova; reserva acumulada diverge do saldo real.
- **Consequências:** o valor é orçamento planejado — gastos do dia a dia não
  registrados no app não reduzem o número.

### ADR-002 — Dia de salário vem de `income_sources.dia_recebimento` (atende: RF01)
- **Contexto:** o usuário citou "dia 10"; poderia ser constante ou configuração.
- **Decisão:** usar o dado já cadastrado nas fontes ativas.
- **Motivo:** evita segunda fonte de verdade; muda junto com o cadastro.
- **Consequências:** várias fontes com dias diferentes geram ciclos entre os
  recebimentos mais próximos.

## Riscos e trade-offs

- Receita do ciclo ainda não materializada → disponível negativo → RF06 destaca e o
  card orienta a gerar projeção.

## Critérios de aceitação

- [x] (RF01) Início/fim do ciclo DEVEM ser derivados de `dia_recebimento`.
- [x] (RF02/RF03) Ciclo atual DEVE mostrar receita − contas ÷ dias restantes.
- [x] (RF04) Próximo ciclo DEVE mostrar receita − contas ÷ dias do ciclo.
- [x] (RF05) Sem fonte ativa, DEVE aparecer a mensagem.
- [x] (RF06) Disponível negativo DEVE aparecer em destaque de alerta.

## Plano de implementação

1. Query + endpoint.
2. Hook + página + item de menu.

## Skills relacionadas

- `.agents/skills/arquitetura/` — query/endpoint/hook.
- `.agents/skills/projecao-financeira/` — uso de `data`/`mes_referencia`.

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
