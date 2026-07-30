# Spec 025 — Simulador de cenários financeiros

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia.

| Campo | Valor |
|-------|-------|
| ID | 025 |
| Slug | `simulador-cenarios` |
| Status | Concluída |
| Criada em | 2026-07-27 |
| Atualizada em | 2026-07-30 |
| Responsável | Lucas Kuhl |

## Objetivo

O usuário PJ do Guardadinho já vê sua projeção financeira real até 12 meses (specs
005-022), mas não tem como testar hipóteses de longo prazo — "e se eu pegasse mais uma
dívida?", "e se eu quitasse essa outra?", "quando eu teria margem para um novo
compromisso?" — sem alterar seus dados reais. Esta spec cria um **Simulador**: um espaço
onde o usuário monta até 10 cenários hipotéticos, cada um partindo da sua situação real
atual, para comparar o impacto de dívidas novas, quitações antecipadas e qualquer outra
receita/despesa hipotética ao longo de até 10 anos, priorizando decisões financeiras
antes de assumi-las de verdade.

## Contexto

O produto já projeta a situação real por até 12 meses (`GET /api/projecao`, spec 005/007,
horizonte fixo do Dashboard pelo ADR-071 do PRD) e já tem dois mecanismos de simulação
pontual e efêmera, sem persistência: "Simulação de Compras" (spec 009, ADR-039/040/041 do
PRD) e o "cenário" de renda hipotética embutido na materialização de projeção
(ADR-017/055 do PRD). Nenhum dos dois permite salvar múltiplas hipóteses para comparar
depois, nem projeta além do horizonte real de 12 meses. O Simulador é um módulo novo e
independente desses dois — não os substitui nem os altera — voltado especificamente a
comparar cenários de longo prazo (até 10 anos) sobre dívidas e qualquer outra alteração
hipotética de receita/despesa, com persistência (reversão pontual de ADR-017/ADR-039,
só para este módulo).

## Escopo

**Dentro do escopo**
- Nova página de nível principal `/simulador`, com item próprio no menu de navegação.
- CRUD de "cenário de simulação": nome, até 10 por usuário, editável (renomear,
  adicionar/remover alterações) e excluível a qualquer momento.
- Quatro tipos de alteração dentro de um cenário, cada uma com mês de início escolhido
  pelo usuário — três hipotéticas e uma corretiva de dado real:
  1. **Nova dívida hipotética** — nome, valor da parcela, quantidade de parcelas.
  2. **Quitação hipotética de uma dívida real ativa** — a dívida deixa de gerar despesa
     no cenário a partir do mês escolhido.
  3. **Item genérico** (qualquer receita ou despesa hipotética) — nome, valor líquido,
     pontual ou recorrente (com mês de término opcional).
  4. **Informar renda de uma fonte real** — referencia uma fonte de renda ativa e
     informa um valor manualmente (bruto, com cálculo tributário, para `nota_fiscal`;
     líquido direto para os demais tipos), a partir do mês escolhido. Ao contrário das
     três anteriores, não é uma hipótese: corrige a baseline (real e cenário) quando a
     fonte é do tipo variável e ainda não tem histórico confirmado suficiente para a
     média de RF07 — sem isso, ela entra com valor zero, sem aviso, distorcendo o saldo
     ([ADR-101](../prd.md#adr-101--quarto-tipo-de-alteração-informar_renda-afeta-a-baseline-real-e-cenário-não-é-um-delta)
     do PRD).
- Avisos ao usuário quando uma conta/fonte do tipo variável não tem histórico
  confirmado suficiente para a média de RF07, ou quando falta configuração tributária
  vigente para algum mês do horizonte — em vez de excluir o valor do cálculo em
  silêncio ([ADR-102](../prd.md#adr-102--avisos-de-dado-ausente-no-simulador-em-vez-de-descarte-silencioso)
  do PRD).
- Prévia da projeção recalculada ao vivo a cada alteração adicionada/removida no
  formulário, sem exigir que o cenário seja salvo antes
  ([ADR-103](../prd.md#adr-103--prévia-da-projeção-via-endpoint-dedicado-desacoplada-da-persistência-do-cenário)
  do PRD).
- Motor de cálculo próprio do Simulador, 100% em memória: cada cenário parte da situação
  real atual (dívidas, contas recorrentes e rendas ativas) e soma as alterações
  hipotéticas, sem nunca gravar em `transactions`/`dividas` reais.
- Horizonte de cálculo interno de até 120 meses (10 anos); horizonte de exibição
  configurável de 1 a 10 anos por visualização.
- Dashboard individual por cenário: saldo projetado mês a mês do cenário comparado à
  projeção real (sem alterações), e despesas por dívida vs. por conta recorrente em cada
  mês (mesma distinção da spec 021).
- Visualização de comparação multi-cenário: até os 10 cenários salvos, lado a lado.
- Bloqueio de criação ao atingir 10 cenários salvos, com mensagem explicando o limite.

**Fora do escopo**
- Qualquer alteração em "Simulação de Compras" (spec 009) ou no "cenário" efêmero de
  renda da materialização de projeção (ADR-017/055 do PRD) — ambos continuam existindo
  exatamente como estão.
- Indicador automático de "a partir de que mês cabe uma nova dívida" — o simulador exibe
  só os números brutos mês a mês; a leitura de quando há margem é do usuário.
- Recálculo de parcelas uniformes na quitação hipotética (fórmula da quitação antecipada
  real, ADR-081 do PRD) — no cenário, quitar só zera as parcelas futuras a partir do mês
  escolhido.
- Cálculo de imposto (Simples/INSS) para itens genéricos de receita — todo item genérico
  é sempre informado em valor líquido direto, mesmo padrão de `income_sources` tipo
  outro/clt (ADR-052 do PRD). Não se aplica à alteração "informar renda" (item 4 acima),
  que segue a regra bruto/líquido da fonte real referenciada, não a regra do item
  genérico.
- Extrapolação de contas/rendas reais do tipo variável por média móvel/tendência — elas
  entram no cenário com a mesma média histórica atual (RF03 do PRD), congelada como valor
  constante em todo o horizonte.
- Histórico de versões de um cenário editado — editar sobrescreve; não há como voltar a
  um estado anterior das alterações.
- Qualquer efeito real: nenhuma alteração simulada cria, edita ou quita uma dívida real,
  nem gera `transactions` reais.
- Cálculo automático de juros em dívidas hipotéticas — mesma decisão de dívidas reais
  (ADR-035 do PRD), sem juros em nenhum lugar do produto.

## Histórias de usuário

- **HU01** — Como usuário, quero criar um cenário de simulação a partir da minha
  situação financeira real, para testar hipóteses sem afetar meus dados reais.
- **HU02** — Como usuário, quero adicionar ao cenário uma nova dívida hipotética, para
  ver o quanto ela comprometeria minha renda futura.
- **HU03** — Como usuário, quero simular a quitação de uma dívida real a partir de um
  mês escolhido, para ver quanto sobra depois de me livrar dela.
- **HU04** — Como usuário, quero adicionar qualquer outra receita ou despesa hipotética
  ao cenário, para simular situações além de dívidas.
- **HU05** — Como usuário, quero ver um dashboard com a projeção mês a mês de cada
  cenário comparada à minha situação real, para entender o impacto das alterações.
- **HU06** — Como usuário, quero comparar vários cenários salvos lado a lado, para
  priorizar quais dívidas quitar e planejar quando poderei assumir novos compromissos.
- **HU07** — Como usuário, quero editar um cenário salvo, para refinar minhas
  simulações sem perder o que já montei.
- **HU08** — Como usuário, quero um limite claro de cenários salvos, para não acumular
  simulações esquecidas indefinidamente.
- **HU09** — Como usuário, quero escolher o horizonte de exibição (1 a 10 anos), para
  focar no prazo que me interessa em cada análise.
- **HU10** — Como usuário, quero informar manualmente o valor de uma fonte de renda
  variável que ainda não tem histórico confirmado, para que ela deixe de entrar
  zerada no cálculo do cenário.
- **HU11** — Como usuário, quero ver o impacto de cada alteração no gráfico
  imediatamente, sem precisar salvar o cenário antes, para explorar hipóteses com
  rapidez.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário autenticado | Cria, edita, exclui e compara cenários de simulação; nenhum dado do simulador é compartilhado entre usuários (RLS por `user_id`, mesmo padrão do PRD) |

## Requisitos Funcionais (EARS)

- **RF01** (HU01) — QUANDO o usuário solicitar a criação de um cenário informando um
  nome, o sistema DEVE criar um registro vazio (sem alterações), associado ao seu
  `user_id`, pronto para receber alterações hipotéticas. _(evento)_
- **RF02** (HU08) — SE o usuário já tiver 10 cenários salvos, ENTÃO o sistema DEVE
  recusar a criação de um novo cenário, informando o limite atingido. _(indesejado)_
- **RF03** (HU02) — O sistema DEVE permitir adicionar a um cenário uma alteração do tipo
  "nova dívida hipotética", com nome, valor de parcela, quantidade de parcelas e mês de
  início. _(ubíquo)_
- **RF04** (HU03) — O sistema DEVE permitir adicionar a um cenário uma alteração do tipo
  "quitação de dívida real", referenciando uma dívida ativa do usuário e um mês a partir
  do qual as parcelas futuras dessa dívida deixam de ser consideradas no cenário.
  _(ubíquo)_
- **RF05** (HU04) — O sistema DEVE permitir adicionar a um cenário uma alteração do tipo
  "item genérico", com nome, tipo (receita ou despesa), valor líquido, mês de início, e
  se é pontual ou recorrente (com mês de término opcional quando recorrente). _(ubíquo)_
- **RF06** (HU01) — QUANDO o usuário solicitar a projeção de um cenário, o sistema DEVE
  calcular, inteiramente em memória e sem gravar em `transactions`/`dividas` reais, o
  saldo mês a mês a partir da situação real atual (dívidas, contas recorrentes e rendas
  ativas) somada às alterações hipotéticas do cenário, para o horizonte solicitado (1 a
  120 meses). _(evento)_
- **RF07** (HU01) — QUANDO calcular a projeção de um cenário, o sistema DEVE incluir
  contas e rendas reais do tipo variável usando a média histórica atual (RF03 do PRD)
  como valor constante ao longo de todo o horizonte, sem recalcular a média mês a mês.
  _(evento)_
- **RF08** (HU05) — O sistema DEVE exibir, para cada cenário, um dashboard com o saldo
  projetado mês a mês do cenário lado a lado com o saldo projetado da situação real (sem
  alterações), incluindo o total de despesas por dívidas e por contas recorrentes em
  cada mês. _(ubíquo)_
- **RF09** (HU06) — O sistema DEVE permitir selecionar até todos os cenários salvos (até
  10) para uma visualização de comparação lado a lado, mostrando o saldo projetado mês a
  mês de cada um. _(ubíquo)_
- **RF10** (HU07) — O sistema DEVE permitir renomear um cenário salvo e adicionar ou
  remover suas alterações hipotéticas a qualquer momento. _(ubíquo)_
- **RF11** (HU07) — O sistema DEVE permitir excluir um cenário salvo, junto com todas as
  suas alterações. _(ubíquo)_
- **RF12** (HU09) — QUANDO o usuário visualizar a projeção individual ou a comparação de
  cenários, o sistema DEVE permitir escolher um horizonte de exibição entre 1 e 10 anos
  (12 a 120 meses). _(evento)_
- **RF13** — SE uma alteração do tipo "quitação de dívida real" referenciar uma dívida
  inativa ou de outro usuário, ENTÃO o sistema DEVE recusar a operação. _(indesejado)_
- **RF14** — SE os valores informados em qualquer alteração hipotética (valor de
  parcela, quantidade de parcelas, valor de item genérico) forem menores ou iguais a
  zero, ENTÃO o sistema DEVE recusar a operação. _(indesejado)_
- **RF15** — Todas as entidades do Simulador (cenários e suas alterações) DEVEM estar
  associadas ao `user_id` do dono, protegidas por RLS, mesmo padrão do PRD RF01.
  _(ubíquo)_
- **RF16** (HU10) — O sistema DEVE permitir adicionar a um cenário uma alteração do tipo
  "informar renda", referenciando uma fonte de renda ativa do usuário, um valor (bruto
  se a fonte for do tipo PJ/nota fiscal, líquido nos demais tipos — mesma regra de
  `income_sources`) e um mês de início. _(ubíquo)_
- **RF17** (HU10) — QUANDO calcular a projeção, o sistema DEVE aplicar toda alteração
  "informar renda" à baseline usada tanto no saldo real quanto no saldo do cenário — ao
  contrário das demais alterações, que só valem no cenário. _(evento)_
- **RF18** — SE uma alteração do tipo "informar renda" referenciar uma fonte de renda
  inativa ou de outro usuário, ENTÃO o sistema DEVE recusar a operação. _(indesejado)_
- **RF19** — SE uma conta recorrente ou fonte de renda do tipo variável não tiver
  histórico real confirmado suficiente para a média de RF07, ou se faltar configuração
  tributária vigente para algum mês do horizonte, ENTÃO o sistema DEVE excluir esse
  item do cálculo daquele mês e reportar um aviso, em vez de contá-lo como zero em
  silêncio. _(indesejado)_
- **RF20** (HU11) — QUANDO o usuário adicionar ou remover uma alteração no formulário,
  o sistema DEVE recalcular e exibir a projeção atualizada imediatamente, sem exigir
  que o cenário seja salvo antes. _(evento)_

## Requisitos Não-Funcionais

- **RNF01** — O cálculo da projeção de um cenário para o horizonte máximo (120 meses)
  DEVE ser concluído dentro da mesma requisição HTTP (síncrono), sem job assíncrono nem
  fila — mesmo espírito do RNF01 do PRD (sem alvo numérico formal, volume baixo, uso
  pessoal).
- **RNF02** — Toda validação de entrada de cenários e alterações DEVE usar zod, mesma
  camada única de validação do projeto (PRD RNF02).
- **RNF03** — Meses de início/término das alterações DEVEM usar o formato
  `mes_referencia` (`"YYYY-MM"`) já padronizado no projeto, no timezone
  `America/Sao_Paulo` (PRD RNF03).
- **RNF04** — O limite de 10 cenários por usuário DEVE ser garantido no Route Handler de
  criação (contagem antes do insert), sem depender de constraint de banco.

## Design técnico

- Nova página `app/(dashboard)/simulador/`: lista os cenários salvos do usuário (nome,
  quantidade de alterações, atalho para abrir) com ação "Novo cenário"; ao abrir um
  cenário, exibe o formulário de alterações hipotéticas e o dashboard individual
  (RF08), reaproveitando os componentes de gráfico já existentes (Recharts, spec 008).
  Uma visualização separada, dentro da mesma página, permite selecionar cenários salvos
  e ver a comparação lado a lado (RF09).
- Motor de cálculo novo (`lib/queries/simulador-projecao.ts`, função
  `calcularProjecaoCenario`): para uma lista de alterações e um horizonte em meses,
  busca as dívidas ativas, `recurring_rules` ativas e `income_sources` ativas do
  usuário (mesmas fontes já lidas por `buscarResumoMensal`/`materializar-projecao.ts`),
  monta a série mensal da situação real (baseline) tratando itens variáveis pela média
  atual congelada (RF07), e depois aplica as alterações por cima: soma a parcela de
  cada nova dívida hipotética a partir do seu mês de início até completar a quantidade
  de parcelas; remove a despesa da dívida quitada a partir do mês escolhido; soma ou
  subtrai cada item genérico conforme tipo/recorrência/mês de início/fim; substitui o
  valor de uma fonte na baseline quando há uma alteração "informar renda" para ela
  (RF16/RF17). Quando um item variável não tem histórico suficiente ou falta vigência
  tributária, é excluído do mês e reportado em `avisos: string[]` (RF19). Nada desse
  cálculo é persistido — é recalculado a cada chamada (mesmo padrão on-demand do
  ADR-001 do PRD). Recebe a lista de alterações como parâmetro (não busca do banco
  internamente), então serve tanto para um cenário salvo quanto para uma lista ainda
  não salva (RF20).
- Endpoint de prévia ao vivo (`POST /api/simulador/projecao`, RF20): recebe
  `{ alteracoes, meses }` direto no corpo (sem `cenario_id`) e chama
  `calcularProjecaoCenario` com o que for enviado — permite à página de detalhe
  recalcular a projeção a cada alteração adicionada/removida no formulário, antes de
  qualquer `PATCH` de persistência. Não passa por `lib/actions/` (não há mutação):
  exceção documentada ao padrão geral de Route Handler → `actions/` (skill
  `arquitetura`).
- Nenhuma função RPC de banco é necessária: ao contrário de dívidas/regras reais (specs
  013/023), nenhuma escrita do Simulador precisa sincronizar `transactions` reais — CRUD
  simples de cenário/alterações e leitura reaproveitando queries já existentes.
- Item novo no menu de navegação lateral, apontando para `/simulador`.

### Contratos (API / dados)

Duas tabelas novas, ambas com `user_id` e RLS por dono (mesmo padrão do restante do
schema):

```
simulador_cenarios
- id uuid PK
- user_id uuid not null references auth.users(id)
- nome text not null
- criado_em timestamptz not null default now()
- atualizado_em timestamptz not null default now()

simulador_alteracoes
- id uuid PK
- cenario_id uuid not null references simulador_cenarios(id) on delete cascade
- user_id uuid not null references auth.users(id)
- tipo text not null  -- 'nova_divida' | 'quitacao_divida' | 'informar_renda' | 'item_generico'
- mes_inicio text not null  -- "YYYY-MM"
- nome text            -- obrigatório para nova_divida e item_generico
- valor_parcela decimal -- obrigatório só para nova_divida
- quantidade_parcelas int -- obrigatório só para nova_divida
- divida_id uuid references dividas(id) -- obrigatório só para quitacao_divida
- fonte_id uuid references income_sources(id) -- obrigatório só para informar_renda
- tipo_transacao text  -- 'receita' | 'despesa', obrigatório só para item_generico
- valor decimal         -- obrigatório para item_generico (líquido direto) e para
                        -- informar_renda (bruto se a fonte for nota_fiscal, líquido
                        -- nos demais tipos)
- recorrencia text      -- 'unico' | 'recorrente', obrigatório só para item_generico
- mes_fim text          -- opcional, só quando item_generico + recorrencia='recorrente'
```

Endpoints (Route Handlers, não Server Actions — ADR-004 do PRD):

```
POST   /api/simulador/cenarios              — cria cenário { nome }
GET    /api/simulador/cenarios              — lista cenários do usuário (resumo)
GET    /api/simulador/cenarios/[id]?meses=120 — definição + projeção calculada
PATCH  /api/simulador/cenarios/[id]          — atualiza nome e/ou substitui alterações
DELETE /api/simulador/cenarios/[id]          — exclui cenário e suas alterações
GET    /api/simulador/comparacao?ids=a,b,c&meses=60 — projeção de múltiplos cenários
POST   /api/simulador/projecao               — prévia ao vivo { alteracoes, meses },
                                                sem depender de cenário salvo (RF20)
```

```json
// PATCH /api/simulador/cenarios/[id]
{
  "nome": "Quitar carro antes de financiar reforma",
  "alteracoes": [
    { "tipo": "quitacao_divida", "divida_id": "uuid-carro", "mes_inicio": "2027-03" },
    {
      "tipo": "nova_divida", "nome": "Financiamento reforma",
      "valor_parcela": 850.00, "quantidade_parcelas": 36, "mes_inicio": "2027-04"
    }
  ]
}

// GET /api/simulador/cenarios/[id]?meses=60 (resposta)
// POST /api/simulador/projecao devolve só "projecao" + "avisos" (sem "cenario"/"alteracoes")
{
  "cenario": { "id": "uuid", "nome": "Quitar carro antes de financiar reforma" },
  "alteracoes": ["..."],
  "projecao": [
    {
      "mes_referencia": "2027-03",
      "saldo_real": 1200.00, "saldo_cenario": 1450.00,
      "despesas_dividas_real": 900.00, "despesas_dividas_cenario": 650.00,
      "despesas_recorrentes_real": 2100.00, "despesas_recorrentes_cenario": 2100.00
    }
  ],
  "avisos": [
    "Fonte de renda \"Freela X\" ainda não tem nenhuma transação confirmada — não entrou no cálculo do cenário. Adicione uma alteração \"Informar renda\" para esta fonte."
  ]
}
```

### Integrações externas

Nenhuma — mesma superfície das demais specs (Supabase Postgres + Auth + RLS).

## Dependências

- PRD (`RF02`/`RF03`, ADR-001) — mesma fonte de dados (dívidas, `recurring_rules`,
  `income_sources`) e mesmo padrão de cálculo on-demand reaproveitados pelo motor do
  Simulador.
- Spec 009 (`009-dividas-compras.md`) — schema de `dividas` referenciado pela
  "quitação de dívida real"; ADR-035/040/041 (sem juros, critério de recomendação,
  parcelamento sem cartão) usados como referência de linguagem, não reaproveitados
  diretamente.
- Spec 021/022 (`021-dashboard-dividas-vs-recorrentes.md`,
  `022-dashboard-dividas-pago-projetado-proximo-mes.md`) — mesmo critério de separação
  despesas por dívida vs. por conta recorrente (ADR-076/078 do PRD), reaproveitado no
  dashboard do cenário (RF08).
- `.agents/skills/database/` — duas tabelas novas, criação manual (SQL Editor), RLS por
  `user_id`.
- `.agents/skills/projecao-financeira/` — motor de cálculo do Simulador replica parte da
  lógica de projeção real; risco de divergência entre as duas implementações.

## Decisões técnicas (ADRs)

### ADR-001 — Cenários passam a ser persistidos, revertendo parcialmente ADR-017/ADR-039 do PRD (atende: RF01)
- **Contexto:** ADR-017 e ADR-039 do PRD decidiram explicitamente que qualquer
  "cenário"/"simulação" no produto é efêmero, sem tabela própria, para evitar
  complexidade de CRUD sem caso de uso comprovado de "consultar depois".
- **Decisão:** só para este módulo (Simulador), cenários passam a ser persistidos em
  tabela própria, até 10 por usuário — ADR-017/ADR-039 continuam valendo para os dois
  mecanismos que motivaram cada uma (cenário de renda da materialização, Simulação de
  Compras), que não são alterados por esta spec.
- **Motivo:** decisão explícita do usuário — o próprio objetivo do Simulador é comparar
  até 10 cenários lado a lado ao longo do tempo, o que só é possível salvando cada um.
- **Consequências:** primeira feature do produto com esse tipo de persistência de
  "hipótese salva"; se no futuro os outros dois mecanismos efêmeros também precisarem
  de comparação salva, isso exige nova spec revisitando ADR-017/ADR-039 diretamente.

### ADR-002 — Motor de cálculo 100% em memória, nunca grava `transactions`/`dividas` reais (atende: RF06)
- **Contexto:** o horizonte de 10 anos (120 meses) é muito maior que qualquer parte do
  sistema hoje (Dashboard fixo em 12 meses, ADR-071 do PRD; materialização real limita
  1-12 meses por chamada); gravar 120 meses de `transactions` hipotéticas por cenário
  (até 10 cenários) poluiria a tabela real e exigiria lógica de limpeza.
- **Decisão:** o Simulador tem um motor de cálculo próprio, que lê os dados reais
  (dívidas/regras/rendas ativas) mas nunca escreve neles nem em `transactions` — o
  resultado existe só na resposta da requisição.
- **Motivo:** decisão explícita do usuário — evita misturar dado hipotético de longo
  prazo com o histórico/projeção real já materializado, e evita lógica de limpeza de
  120 meses × 10 cenários de transações fantasma.
- **Consequências:** o motor de cálculo do Simulador duplica parte da lógica de
  `buscarResumoMensal`/`materializar-projecao.ts` (fonte de dados e regras de
  fixo/variável), sem reaproveitar código diretamente — risco de divergência entre as
  duas implementações ao longo do tempo, mesmo trade-off já aceito no ADR-057 do PRD.

### ADR-003 — Cenário nasce da situação real atual, não do zero (atende: RF06)
- **Contexto:** era preciso decidir se cada cenário é construído puramente do zero pelo
  usuário ou se herda automaticamente dívidas/contas/rendas já cadastradas.
- **Decisão:** todo cenário parte da situação real ativa (dívidas, `recurring_rules`,
  `income_sources`) como baseline; o usuário só cadastra as alterações (deltas) sobre
  essa base, nunca recadastra o que já existe.
- **Motivo:** decisão explícita do usuário — evita duplicar manualmente todas as contas
  e rendas reais em cada um dos 10 cenários só para testar uma hipótese pontual.
- **Consequências:** a baseline de um cenário muda automaticamente se o usuário editar
  seus dados reais depois (ADR-006 do PRD desta spec reforça: nada é congelado) — o
  cenário sempre reflete a situação real mais atual no momento em que é aberto.

### ADR-004 — Contas/rendas variáveis entram com a média atual congelada (atende: RF07)
- **Contexto:** `recurring_rules`/`income_sources` do tipo variável são estimadas pela
  média das últimas transações reais (RF03 do PRD); projetar essa média por 10 anos
  exigiria decidir como ela evolui no tempo, sem dado real para embasar a previsão.
- **Decisão:** o valor médio atual de cada item variável é calculado uma única vez (mesma
  fórmula do RF03 do PRD) e usado como valor constante em todos os meses do horizonte do
  Simulador — sem tentativa de prever tendência.
- **Motivo:** decisão explícita do usuário — evita estender a lógica de estimativa por
  média para um horizonte muito além do que ela foi desenhada para cobrir.
- **Consequências:** em horizontes longos, itens variáveis (ex.: luz, nota fiscal
  variável) provavelmente divergem da realidade — aceito como limitação conhecida do
  Simulador, sem indicador de incerteza na UI.

### ADR-005 — Quitação hipotética simplificada, sem recalcular parcelas uniformes (atende: RF04)
- **Contexto:** a quitação antecipada real (spec 023, ADR-081 do PRD) recalcula parcelas
  restantes de forma uniforme entre duas estratégias (manter valor ou manter
  quantidade); reaproveitar essa fórmula no cenário exigiria também simular o valor do
  abatimento.
- **Decisão:** no cenário, "quitar" uma dívida real significa apenas zerar suas parcelas
  futuras a partir do mês escolhido — sem simular um valor de abatimento nem recalcular
  parcelas uniformes.
- **Motivo:** decisão explícita do usuário — o objetivo do cenário é responder "quanto
  sobra se essa dívida deixar de pesar no orçamento a partir de tal mês", não simular o
  mecanismo financeiro exato da quitação antecipada real.
- **Consequências:** o valor "economizado" no cenário é sempre a parcela cheia
  eliminada, mesmo que na vida real uma quitação antecipada raramente aconteça
  exatamente no limite de uma parcela — simplificação aceita.

### ADR-006 — Item genérico sempre em valor líquido direto, sem cálculo de imposto (atende: RF05)
- **Contexto:** uma receita hipotética genérica poderia, em tese, ser tratada como nota
  fiscal (bruto + `pj_tax_config`) ou como valor já líquido (padrão outro/clt, ADR-052
  do PRD).
- **Decisão:** todo item genérico de receita no Simulador é sempre informado em valor
  líquido direto pelo usuário — nunca passa por `pj_tax_config`.
- **Motivo:** decisão explícita do usuário — mantém o item genérico simples e evita
  acoplar o Simulador à vigência tributária corrente para hipóteses que já são, por
  natureza, imprecisas no longo prazo.
- **Consequências:** simular uma nova nota fiscal PJ especificamente (com cálculo de
  Simples/INSS) não é possível via item genérico — só via "nova dívida" (não se aplica)
  ou fora do Simulador, cadastrando uma fonte de renda real.

### ADR-007 — Limite de 10 cenários com bloqueio na criação do 11º (atende: RF02)
- **Contexto:** era preciso decidir o comportamento ao atingir o limite: bloquear ou
  substituir automaticamente o cenário mais antigo.
- **Decisão:** a criação de um 11º cenário é recusada, com mensagem explicando o limite
  — o usuário precisa excluir algum cenário existente antes.
- **Motivo:** decisão explícita do usuário — evita perder silenciosamente um cenário
  antigo que ainda podia ser relevante, mesmo que menos recente.
- **Consequências:** a UI de criação precisa checar a contagem atual e desabilitar/
  explicar a ação quando o limite for atingido (RNF04).

### ADR-008 — Edição de cenário substitui a lista completa de alterações, sem CRUD granular por item (atende: RF10)
- **Contexto:** era preciso decidir entre endpoints de CRUD individual por alteração
  (`POST/PATCH/DELETE .../alteracoes/[id]`) ou um único `PATCH` no cenário que recebe a
  lista completa de alterações desejada.
- **Decisão:** `PATCH /api/simulador/cenarios/[id]` recebe a lista completa de
  alterações e substitui o conjunto anterior inteiro (mesmo nome pode ou não mudar
  junto).
- **Motivo:** volume baixo por cenário (poucas alterações por hipótese) — múltiplos
  endpoints granulares seriam complexidade não justificada frente a um único `PATCH`
  que já resolve renomear e adicionar/remover ao mesmo tempo.
- **Consequências:** o client sempre reenvia a lista completa de alterações a cada
  edição, mesmo que só uma tenha mudado — aceitável dado o volume baixo (RNF01 do PRD).

### ADR-009 — Sem função RPC — nenhuma escrita do Simulador exige atomicidade multi-tabela (atende: RNF04)
- **Contexto:** outras features do domínio de dívidas (specs 013/023) precisaram de
  função RPC porque a escrita precisava sincronizar a tabela de domínio com
  `transactions` reais numa única transação de banco.
- **Decisão:** CRUD de cenário/alterações usa o client Supabase normal, sem função RPC —
  a exclusão de um cenário usa `on delete cascade` para remover suas alterações.
- **Motivo:** o Simulador nunca escreve em `transactions`/`dividas` reais (ADR-002) —
  não há necessidade de atomicidade entre tabelas de domínios diferentes, só entre
  `simulador_cenarios` e `simulador_alteracoes`, já coberta pelo `cascade`.
- **Consequências:** nenhuma ação manual de criação de função no Supabase é necessária
  para esta spec, diferente das specs 013/023.

### ADR-010 — "Informar renda" afeta a baseline (real e cenário), não é um delta (atende: RF16, RF17)
- **Contexto:** descoberto em produção (relato de usuário: "não importa minha renda
  mensal"): uma fonte de renda variável sem histórico confirmado entrava com valor
  zero na baseline, sem nenhuma forma de contorno — as outras três alterações são
  hipóteses que só valem dentro do cenário, o que não resolveria uma lacuna de dado
  real.
- **Decisão:** "informar renda" é aplicada à baseline usada tanto para `saldo_real`
  quanto para `saldo_cenario`, seguindo a mesma regra bruto/líquido de
  `income_sources` conforme o tipo da fonte referenciada.
- **Motivo:** decisão explícita do usuário — o problema não é uma hipótese a testar,
  é um dado real que falta; tratar como delta de cenário deixaria o "saldo real"
  incorreto mesmo assim.
- **Consequências:** o Simulador passa a ter uma alteração fora do modelo "cenário =
  real + deltas" das outras três, documentado aqui para não confundir extensões
  futuras (ver ADR-101 do PRD para o histórico completo da decisão).

### ADR-011 — Avisos de dado ausente, em vez de descarte silencioso (atende: RF19)
- **Contexto:** o mesmo caso que motivou o ADR-010 revelou que contas recorrentes
  variáveis sem histórico e meses sem `pj_tax_config` vigente também eram excluídos
  do cálculo sem nenhuma indicação ao usuário.
- **Decisão:** `calcularProjecaoCenario` retorna `avisos: string[]`, populado sempre
  que um item variável sem histórico ou um mês sem vigência tributária é excluído —
  mesmo conceito já usado pela materialização real (ADR-019 do PRD), aplicado aqui
  num array próprio do Simulador.
- **Motivo:** decisão explícita do usuário — mesmo princípio de transparência já
  validado no restante do produto: falha parcial visível é preferível a um número
  incompleto sem explicação.
- **Consequências:** a UI precisa de um lugar para exibir os avisos (banner + toast
  na página de detalhe); nenhuma tabela nova — os avisos são computados a cada
  chamada, nunca persistidos (ver ADR-101/ADR-102 do PRD).

### ADR-012 — Prévia ao vivo via endpoint dedicado, desacoplada da persistência (atende: RF20)
- **Contexto:** a página de detalhe só recalculava a projeção a partir de alterações
  já salvas — adicionar/remover uma alteração no formulário não mudava o gráfico até
  o usuário clicar em "Salvar cenário", relatado como "o gráfico não muda conforme eu
  altero".
- **Decisão:** novo endpoint `POST /api/simulador/projecao`, que recebe a lista de
  alterações e o horizonte direto no corpo (sem depender de um `cenario_id`
  persistido) e devolve a mesma projeção; a página de detalhe passa a alimentar os
  gráficos com esse endpoint a partir do estado local do formulário, não mais do
  `GET /api/simulador/cenarios/[id]`.
- **Motivo:** decisão explícita do usuário — feedback imediato é o valor central de
  um simulador; exigir salvar antes de ver o impacto de uma hipótese contraria o
  objetivo da feature (HU01).
- **Consequências:** primeiro `POST` do projeto que não persiste nada (ver ADR-103 do
  PRD e a exceção documentada na skill `arquitetura`); `GET
  /api/simulador/cenarios/[id]` continua calculando sua própria projeção também,
  agora redundante com o preview para esse caso — mantido por simplicidade, sem
  consumidor próprio além da carga inicial das alterações salvas.

## Riscos e trade-offs

- Duplicação de lógica de projeção entre o motor do Simulador e
  `buscarResumoMensal`/`materializar-projecao.ts` reais (ADR-002) → mitigação: nenhuma
  automática (sem testes no projeto); revisão manual cuidadosa ao alterar qualquer uma
  das duas implementações, sinalizada na skill `projecao-financeira`.
- Média histórica congelada por até 10 anos (ADR-004) pode divergir muito da realidade
  em horizontes longos → aceito pelo usuário como limitação conhecida, sem mitigação
  automática.
- Sem histórico de versões de um cenário editado → o usuário perde o estado anterior ao
  editar alterações → mitigação: nenhuma automática; revisitar em spec futura se
  necessário.
- Cálculo de até 120 meses para até 10 cenários simultâneos na comparação pode ficar
  perceptível em volume alto de dívidas/regras/rendas → aceito sem alvo numérico formal
  (RNF01), mesmo critério do PRD para uso pessoal de baixo volume.
- Enum novo (`informar_renda`) exige lembrar de atualizar o `CHECK` constraint da
  coluna `tipo` em `simulador_alteracoes` no Supabase, não só o código/schema zod —
  já aconteceu de esquecer isso em produção (`insert` falhando com erro genérico) →
  mitigação: lição registrada na skill `database` como anti-padrão.
- `GET /api/simulador/cenarios/[id]` e `POST /api/simulador/projecao` calculam a
  mesma coisa por caminhos parcialmente redundantes → mitigação: nenhuma automática;
  aceito por simplicidade (ADR-012), revisar se um consumidor futuro expuser
  divergência entre os dois.

## Critérios de aceitação

- [ ] (RF01) QUANDO o usuário criar um cenário informando um nome, o sistema DEVE criar
      um cenário vazio associado ao seu `user_id`.
- [ ] (RF02) SE o usuário já tiver 10 cenários salvos, ENTÃO a criação de um novo DEVE
      ser recusada com mensagem explicando o limite.
- [ ] (RF03) O sistema DEVE aceitar uma alteração "nova dívida hipotética" com nome,
      valor de parcela, quantidade de parcelas e mês de início.
- [ ] (RF04) O sistema DEVE aceitar uma alteração "quitação de dívida real" referenciando
      uma dívida ativa do usuário e um mês de início.
- [ ] (RF05) O sistema DEVE aceitar uma alteração "item genérico" com nome, tipo, valor
      líquido, mês de início e pontual/recorrente (com mês de término opcional).
- [ ] (RF06) QUANDO solicitada a projeção de um cenário, o sistema DEVE calcular o saldo
      mês a mês (situação real + alterações) em memória, sem gravar `transactions`/
      `dividas` reais, para o horizonte solicitado (1-120 meses).
- [ ] (RF07) A projeção DEVE usar a média histórica atual de itens variáveis como valor
      constante em todo o horizonte, sem recalculá-la mês a mês.
- [ ] (RF08) O dashboard de um cenário DEVE mostrar saldo do cenário e saldo real lado a
      lado, com despesas por dívida e por conta recorrente em cada mês.
- [ ] (RF09) O sistema DEVE permitir comparar até 10 cenários salvos simultaneamente,
      mostrando o saldo projetado mês a mês de cada um.
- [ ] (RF10) O sistema DEVE permitir renomear um cenário e adicionar/remover suas
      alterações a qualquer momento.
- [ ] (RF11) O sistema DEVE permitir excluir um cenário e todas as suas alterações.
- [ ] (RF12) O sistema DEVE permitir escolher o horizonte de exibição entre 1 e 10 anos
      em qualquer visualização de projeção/comparação.
- [ ] (RF13) SE a dívida referenciada numa quitação hipotética estiver inativa ou for de
      outro usuário, ENTÃO a operação DEVE ser recusada.
- [ ] (RF14) SE algum valor de alteração hipotética for menor ou igual a zero, ENTÃO a
      operação DEVE ser recusada.
- [ ] (RF15) Todo cenário e alteração DEVEM estar associados ao `user_id` do dono e
      protegidos por RLS.
- [ ] (RF16) O sistema DEVE aceitar uma alteração "informar renda" referenciando uma
      fonte de renda ativa, com valor (bruto ou líquido conforme o tipo da fonte) e
      mês de início.
- [ ] (RF17) A alteração "informar renda" DEVE afetar tanto `saldo_real` quanto
      `saldo_cenario` na projeção.
- [ ] (RF18) SE a fonte de renda referenciada em "informar renda" estiver inativa ou
      for de outro usuário, ENTÃO a operação DEVE ser recusada.
- [ ] (RF19) SE uma conta/fonte variável não tiver histórico suficiente, ou faltar
      vigência tributária para um mês, ENTÃO o sistema DEVE excluir o item daquele
      mês e reportar um aviso em `avisos`.
- [ ] (RF20) QUANDO uma alteração for adicionada ou removida no formulário, o
      sistema DEVE recalcular e exibir a projeção sem exigir que o cenário seja
      salvo antes.

## Plano de implementação

1. Criar as tabelas `simulador_cenarios` e `simulador_alteracoes` no Supabase (SQL
   Editor), com RLS por `user_id` e `on delete cascade` de alterações ao excluir o
   cenário.
2. `lib/schemas/simulador.schema.ts` (zod) — cenário (`nome`) e alteração (união
   discriminada por `tipo`, com os campos obrigatórios de cada tipo).
3. `lib/queries/simulador-projecao.ts` — motor de cálculo da projeção (baseline real +
   deltas do cenário), reaproveitando as mesmas fontes de dados de
   `buscarResumoMensal`; `lib/queries/simulador.ts` fica só com CRUD de leitura
   (cenários/alterações salvos).
4. `lib/actions/simulador.ts` — CRUD de cenários (criar, listar, atualizar, excluir),
   com checagem do limite de 10 (RF02) antes de criar.
5. Route Handlers: `app/api/simulador/cenarios/route.ts` (POST/GET),
   `app/api/simulador/cenarios/[id]/route.ts` (GET/PATCH/DELETE),
   `app/api/simulador/comparacao/route.ts` (GET).
6. `hooks/use-simulador.ts` (TanStack Query) — listar cenários, projeção individual,
   comparação multi-cenário, mutations de criar/editar/excluir.
7. Nova página `app/(dashboard)/simulador/` — lista de cenários, formulário de
   alterações hipotéticas por tipo, dashboard individual (Recharts) e visualização de
   comparação multi-cenário com seletor de horizonte (1-10 anos).
8. Novo item no menu lateral (`Sidebar`) apontando para `/simulador`.
9. Verificação manual (sem testes automatizados, PRD → Restrições): criar cenário,
   adicionar cada tipo de alteração, conferir saldo projetado vs. real, comparar
   múltiplos cenários, editar/excluir cenário, atingir o limite de 10, validações de
   erro (dívida inativa/de outro usuário, valores ≤ 0).
10. (Pós-lançamento, bugfix) Adicionar coluna `fonte_id` e o valor `'informar_renda'`
    ao `CHECK` de `tipo` em `simulador_alteracoes` (ALTER TABLE manual); novo tipo de
    alteração "informar renda" no schema/motor/UI (RF16-RF18, ADR-010).
11. (Pós-lançamento, bugfix) `avisos: string[]` no motor de cálculo e na UI (banner +
    toast), para itens variáveis sem histórico ou meses sem vigência tributária
    (RF19, ADR-011).
12. (Pós-lançamento, bugfix) `POST /api/simulador/projecao` + `useProjecaoPreview` —
    prévia ao vivo consumida pela página de detalhe a partir do estado local do
    formulário (RF20, ADR-012).

## Skills relacionadas

- `.agents/skills/arquitetura/` — nova página e Route Handlers seguindo a estrutura
  já usada por dívidas/transações.
- `.agents/skills/database/` — duas tabelas novas, criação manual (SQL Editor), RLS por
  `user_id`.
- `.agents/skills/seguranca/` — validação zod nos novos endpoints; RLS por `user_id`
  sem policy especial.
- `.agents/skills/projecao-financeira/` — motor de cálculo do Simulador replica lógica
  de projeção real; é a lógica mais arriscada de errar em silêncio nesta spec.
- `.agents/skills/convencoes/` — nomenclatura em português das tabelas/campos novos.
- `.agents/skills/tecnologias/nextjs/` — Route Handlers, nova rota `/simulador`.
- `.agents/skills/tecnologias/forms/` — formulário de alterações hipotéticas por tipo.
- `.agents/skills/tecnologias/tanstack/` — hooks de query/mutation novos.
- `.agents/skills/tecnologias/recharts/` — gráficos do dashboard individual e da
  comparação multi-cenário.

## Checklist de autorrevisão da spec

- [x] Nenhum marcador `[NECESSITA CLARIFICAÇÃO]` pendente.
- [x] Todo RF é observável, testável e usa um padrão EARS.
- [x] Todo RF rastreia a uma história de usuário; todo critério rastreia a um RF.
- [x] "Fora do escopo" está preenchido.
- [x] RNF são mensuráveis (sem termos vagos).
- [x] Critérios de aceitação são verificáveis.
- [x] Toda ADR tem motivo e alternativas descartadas.
- [x] A spec não contém código de produção (descreve o quê/porquê, não o como).
- [x] Sem complexidade não justificada (sem RPC onde não há atomicidade multi-tabela
      real; sem CRUD granular de alteração onde um `PATCH` único resolve).
