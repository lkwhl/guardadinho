# Spec 006 — Overhaul do dashboard: destaque de saldo, gráfico de correlação e análise com IA

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia.

| Campo | Valor |
|-------|-------|
| ID | 006 |
| Slug | `dashboard-analise-ia` |
| Status | Concluída |
| Criada em | 2026-07-06 |
| Atualizada em | 2026-07-06 |
| Responsável | Usuário (dono do produto) |

## Objetivo

Tornar o dashboard entregue pela spec 005 mais direto e mais rico: destacar a
pergunta que o usuário mais quer responder ("quanto vai sobrar depois de
todas as contas recorrentes"), visualizar receita e despesa lado a lado, e
oferecer uma análise gerada por IA sobre gastos e previsão de renda — sem
o usuário precisar interpretar os números sozinho.

## Contexto

A spec 005 entregou o dashboard inicial: gráfico de linha do saldo
projetado por mês e uma lista de variação de gastos por categoria, ambos
como componentes próprios em SVG (sem lib externa — `@tremor/react` é
incompatível com React 19, ver ADR-006 daquela spec). Esta spec não refaz
esse trabalho; ela adiciona três coisas em cima do que já existe: um card
de destaque, um gráfico complementar, e a primeira integração com IA do
projeto (Claude, via Anthropic API).

Esta é também a primeira feature do produto que introduz um custo pago por
uso — todo o resto do projeto roda em plano free tier (Supabase, Vercel).
O usuário confirmou estar ciente e de acordo com essa exceção.

## Escopo

**Dentro do escopo**
- Card de destaque no topo do dashboard com o saldo projetado do mês
  inicial do horizonte (o "quanto vai sobrar" perguntado pelo usuário).
- Gráfico de barras (componente próprio, SVG) com receita líquida total e
  despesa total por mês, complementando — sem substituir — o gráfico de
  linha de saldo já existente.
- Botão "Analisar com IA": uma chamada ao Claude (`claude-opus-4-8`,
  thinking adaptativo) por clique, enviando o resumo já calculado (saldo
  por mês + variação por categoria) e exibindo o texto de análise
  retornado.
- Configuração da chave `ANTHROPIC_API_KEY` como variável de ambiente
  server-side.

**Fora do escopo**
- Chat interativo ou qualquer conversa de múltiplos turnos com a IA — só
  uma chamada única por clique, sem histórico de conversa.
- Enviar transações individuais para a IA — só o resumo agregado
  (saldo por mês, variação por categoria).
- Uso de tools, agentes ou Managed Agents — a tarefa é bem especificada
  (analisar um resumo já calculado), não exige exploração aberta.
- Persistir as análises geradas — cada clique gera um resultado efêmero,
  exibido só na tela, sem tabela nova no banco.
- Limite de uso, alerta de custo estimado por chamada, ou qualquer
  mecanismo de controle de gasto — decisão explícita do usuário nesta
  fase (ver Riscos).
- Qualquer alteração na lógica de materialização de projeção ou no
  cálculo de saldo/variação já entregues pela spec 005 — esta spec só
  consome `buscarResumoMensal`, não o modifica.

## Histórias de usuário

- **HU01** — Como usuário, quero ver quanto vai sobrar em destaque no
  dashboard, para saber minha situação financeira sem precisar interpretar
  um gráfico.
- **HU02** — Como usuário, quero ver receita e despesa do mês lado a lado
  num gráfico, para entender visualmente a relação entre o que entra e o
  que sai.
- **HU03** — Como usuário, quero pedir uma análise de IA sobre meus gastos
  e minha previsão de renda, para receber insights que eu não enxergaria só
  olhando os números.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário autenticado (único usuário da V1) | Consulta o dashboard, solicita a análise de IA sob demanda |

## Requisitos Funcionais (EARS)

- **RF01** (HU01) — O sistema DEVE exibir, no topo do dashboard, um card de
  destaque com o saldo projetado do mês inicial do horizonte consultado.
  _(ubíquo)_
- **RF02** (HU02) — O sistema DEVE exibir um gráfico de barras com receita
  líquida total e despesa total por mês, para o mesmo horizonte já
  materializado exibido no gráfico de saldo. _(ubíquo)_
- **RF03** (HU03) — QUANDO o usuário clicar em "Analisar com IA", o sistema
  DEVE enviar o resumo mensal (saldo por mês e variação por categoria) ao
  Claude e exibir o texto de análise retornado. _(evento)_
- **RF04** (HU03) — O sistema DEVE gerar a análise usando o modelo
  `claude-opus-4-8` com thinking adaptativo, numa única chamada por clique
  (sem histórico de conversa, sem tools). _(ubíquo)_
- **RF05** (HU03) — O sistema DEVE produzir a análise em português,
  refletindo exclusivamente os dados do resumo enviado (sem inventar
  números que não estejam nele). _(ubíquo)_
- **RF06** (HU03) — SE a chamada ao Claude falhar (rede, limite de taxa,
  chave inválida ou qualquer erro da API), ENTÃO o sistema DEVE exibir uma
  mensagem de erro tratável ao usuário, sem expor detalhes técnicos da
  API. _(indesejado)_
- **RF07** (HU03) — SE o resumo mensal não tiver nenhum dado (nenhuma
  transação materializada no horizonte), ENTÃO o sistema DEVE informar
  que não há dado suficiente para analisar, sem chamar o Claude.
  _(indesejado)_
- **RF08** (HU03) — O sistema NÃO DEVE persistir a análise gerada — cada
  clique solicita e exibe um novo resultado, sem gravar em banco.
  _(ubíquo)_
- **RF09** — O sistema DEVE manter a chave da API do Claude
  (`ANTHROPIC_API_KEY`) apenas em variável de ambiente do servidor, nunca
  exposta ao client. _(ubíquo)_

## Requisitos Não-Funcionais

- **RNF01** — A chamada ao Claude DEVE ocorrer inteiramente em um Route
  Handler (server-side) — o client nunca chama a Anthropic API
  diretamente (RNF02 do PRD, mesma regra de segredos em variável de
  ambiente).
- **RNF02** — Esta feature introduz a primeira exceção paga à Restrição de
  "manter Supabase e Vercel em free tier" do PRD — sem alvo numérico de
  custo formal (uso pessoal, baixo volume: uma chamada por clique), mas
  documentada como exceção explícita, não uma omissão.

## Design técnico

Estende o dashboard da spec 005 sem alterar sua lógica de cálculo
(`lib/queries/projecao.ts`, `buscarResumoMensal`) — os novos componentes
consomem o mesmo resumo já retornado por ela.

- `components/dashboard/saldo-destaque-card.tsx` — card com o saldo do mês
  inicial (`saldo_por_mes[0]`), destacado visualmente (número grande).
- `components/dashboard/receita-despesa-chart.tsx` — gráfico de barras
  próprio (SVG/CSS, mesmo padrão da ADR-006 da spec 005), com duas séries
  por mês. Como `buscarResumoMensal` hoje só retorna `saldo` (não a
  receita e a despesa separadas), a query precisa expor os dois totais por
  mês — não recalcular nada novo, só não descartar um valor já somado
  internamente.
- `lib/actions/gerar-analise-ia.ts` — função que recebe o resumo mensal
  (`ResumoMensal` de `lib/queries/projecao.ts`), monta um prompt em
  português descrevendo os dados, e chama a Anthropic API (modelo
  `claude-opus-4-8`, `thinking: {type: "adaptive"}`, sem tools, sem
  streaming — resposta é um texto curto). Consultar
  `.claude/skills/claude-api/` (carregada nesta sessão) para a sintaxe
  exata do SDK TypeScript ao implementar.
- `app/api/dashboard/analise/route.ts` — `POST`, body opcional
  (`mes_inicial`, `meses`, mesmos parâmetros do resumo do dashboard),
  chama `buscarResumoMensal` e depois `gerarAnaliseIA`.
- `hooks/use-analise-ia.ts` — `useMutation` (TanStack Query) para o botão
  "Analisar com IA".

### Contratos (API / dados)

**`POST /api/dashboard/analise`** → body `{ "mes_inicial"?: "2026-08", "meses"?: 6 }` →
`200 { "texto": "Seus gastos com Luz aumentaram 12% em relação à média dos últimos 3 meses..." }`
`422 { "error": "Nenhuma transação materializada neste horizonte ainda." }` (RF07)
`503 { "error": "Não foi possível gerar a análise agora. Tente novamente." }` (RF06)

Nenhuma tabela nova. `ResumoMensal` (`lib/queries/projecao.ts`, spec 005)
ganha os totais de receita e despesa por mês (hoje só expõe `saldo`, que
já é a subtração dos dois) — sem novo cálculo, só expor o que já é somado
internamente antes de virar `saldo`.

### Integrações externas

**Anthropic API (Claude)** — primeira integração de terceiros paga do
projeto. Requer `ANTHROPIC_API_KEY` (variável de ambiente, nunca
commitada — mesmo padrão de segredos já usado para as chaves do Supabase,
skill `seguranca`). Ambiente único (produção) — sem sandbox/staging, já
que o projeto não tem ambiente de staging (Restrições do PRD). Sem
Managed Agents, sem MCP, sem tools — só `POST /v1/messages` via SDK
oficial (`@anthropic-ai/sdk`).

## Dependências

- Spec 005 (`005-transacoes-projecao-dashboard.md`, Concluída) —
  `lib/queries/projecao.ts` (`buscarResumoMensal`) e os componentes de
  gráfico próprios (ADR-006) são a base desta spec.
- `.agents/skills/tecnologias/tanstack/` — `useMutation` para o botão de
  análise.
- Skill `claude-api` (carregada nesta sessão, referência para
  implementação do SDK Anthropic — model IDs, thinking adaptativo,
  tratamento de erros).

## Decisões técnicas (ADRs)

### ADR-001 — Chamada única ao Claude, sem tools/agentes (atende: RF03, RF04)
- **Contexto:** era preciso decidir o "tier" de uso da API do Claude —
  chamada única, workflow com tools, ou um agente (Managed Agents).
- **Decisão:** uma única chamada a `POST /v1/messages` por clique, sem
  ferramentas, sem histórico de conversa multi-turno.
- **Motivo:** a tarefa é bem especificada (analisar um resumo já
  calculado e produzir um texto) — não exige exploração aberta,
  ferramentas próprias, nem um ambiente de execução. Um agente seria
  complexidade não justificada por este requisito (gate de simplicidade).
- **Consequências:** se o usuário quiser fazer perguntas livres sobre os
  próprios dados no futuro (chat), isso exige uma spec nova revisitando
  esta decisão — explicitamente fora de escopo aqui.

### ADR-002 — `claude-opus-4-8` com thinking adaptativo, sem streaming (atende: RF04)
- **Contexto:** era preciso escolher o modelo e decidir se a resposta é
  transmitida via streaming.
- **Decisão:** `claude-opus-4-8` (modelo mais capaz, escolhido pelo
  usuário mesmo ciente do custo maior por chamada) com
  `thinking: {type: "adaptive"}`; sem streaming, já que a resposta é um
  texto curto (um parágrafo de análise), sem risco de timeout.
- **Motivo:** decisão do usuário (custo vs. qualidade); thinking
  adaptativo é o padrão recomendado para qualquer tarefa que envolva
  algum raciocínio (aqui, interpretar números financeiros).
- **Consequências:** custo por clique mais alto do que um modelo menor
  (Sonnet/Haiku) teria; aceitável dado o uso pessoal e esporádico
  (sob demanda, não automático — RF03).

### ADR-003 — Análise efêmera, sem persistência (atende: RF08)
- **Contexto:** era preciso decidir se cada análise gerada vira um
  registro consultável depois ou não.
- **Decisão:** a análise não é salva — existe só na tela até o usuário
  navegar para outro lugar ou pedir uma nova.
- **Motivo:** decisão do usuário — evita criar uma tabela nova e toda a
  camada de CRUD associada para um recurso que ainda não tem um caso de
  uso claro de "consultar depois".
- **Consequências:** se o usuário quiser comparar análises de datas
  diferentes no futuro, isso exige revisitar esta decisão (nova coluna/
  tabela, spec própria).

### ADR-004 — Novo gráfico como componente próprio, mesmo padrão da spec 005 (atende: RF02)
- **Contexto:** o gráfico de correlação receita/despesa precisa do mesmo
  tratamento visual dos gráficos já existentes (linha de saldo, variação
  por categoria).
- **Decisão:** implementar como componente SVG/CSS próprio, sem lib
  externa — mesma decisão e mesmo motivo já registrados na ADR-006 da
  spec 005 (`@tremor/react` incompatível com React 19).
- **Motivo:** manter consistência visual e técnica; não há motivo novo
  para revisitar a decisão sobre lib de gráficos nesta spec.
- **Consequências:** nenhuma nova — mesmas já aceitas na spec 005.

## Riscos e trade-offs

- **Risco:** esta é a primeira feature do projeto com custo pago por uso,
  divergindo da Restrição de free tier do PRD. → Mitigação: nenhuma
  automática (sem limite de chamadas, sem estimativa de custo prévio) —
  decisão explícita do usuário; o uso sob demanda (RF03) já limita a
  frequência de chamadas ao que o próprio usuário decidir clicar.
- **Risco:** sem `ANTHROPIC_API_KEY` configurada, toda chamada falha. →
  Mitigação: RF06 trata isso como erro tratável (toast), e o usuário
  precisa configurar a chave antes de usar o recurso (ver Plano de
  implementação).
- **Risco:** a IA pode "alucinar" números que não batem com o resumo
  enviado. → Mitigação: RF05 exige que o prompt instrua explicitamente a
  IA a se ater aos dados fornecidos; não há verificação automática pós-
  resposta nesta spec (fora de escopo — exigiria parsing estruturado da
  saída, complexidade não justificada para um texto livre de análise).

## Critérios de aceitação

- [ ] (RF01) O sistema DEVE exibir um card de destaque com o saldo
  projetado do mês inicial do horizonte no topo do dashboard.
- [ ] (RF02) O sistema DEVE exibir um gráfico de barras com receita
  líquida e despesa totais por mês, para o mesmo horizonte do gráfico de
  saldo.
- [ ] (RF03) QUANDO o usuário clicar em "Analisar com IA", o sistema DEVE
  chamar o Claude com o resumo mensal e exibir o texto retornado.
- [ ] (RF04) A chamada DEVE usar `claude-opus-4-8` com thinking
  adaptativo, sem tools e sem streaming.
- [ ] (RF05) O texto de análise DEVE estar em português e restrito aos
  dados do resumo enviado.
- [ ] (RF06) SE a chamada ao Claude falhar, ENTÃO o sistema DEVE exibir
  uma mensagem de erro tratável sem detalhes técnicos da API.
- [ ] (RF07) SE não houver dado no resumo mensal, ENTÃO o sistema DEVE
  informar isso ao usuário sem chamar o Claude.
- [ ] (RF08) O sistema NÃO DEVE gravar a análise gerada em nenhuma
  tabela.
- [ ] (RF09) `ANTHROPIC_API_KEY` DEVE estar acessível somente no
  servidor (nunca em código client-side ou variável `NEXT_PUBLIC_*`).

## Plano de implementação

1. Adicionar `ANTHROPIC_API_KEY` ao `.env.example` (sem valor real) e
   instalar `@anthropic-ai/sdk`.
2. Atualizar `lib/queries/projecao.ts` (`buscarResumoMensal`) para expor
   receita e despesa totais por mês, além do `saldo` já calculado.
3. Criar `components/dashboard/saldo-destaque-card.tsx` (RF01) e
   `components/dashboard/receita-despesa-chart.tsx` (RF02).
4. Criar `lib/actions/gerar-analise-ia.ts` — monta o prompt e chama a
   Anthropic API (consultar a skill `claude-api` para a sintaxe exata do
   SDK, thinking adaptativo e tratamento de erros/tipos de exceção).
5. Criar `app/api/dashboard/analise/route.ts` (POST), validando que o
   resumo mensal tem dado antes de chamar o Claude (RF07).
6. Criar `hooks/use-analise-ia.ts` e o componente do botão "Analisar com
   IA" + exibição do texto retornado.
7. Atualizar `app/(dashboard)/page.tsx` para incluir o card de destaque,
   o novo gráfico, e o botão de análise, mantendo os componentes da spec
   005.
8. Verificar manualmente (sem testes automatizados, ver Restrições do
   PRD): card exibindo o saldo correto, gráfico de barras batendo com os
   números do gráfico de linha existente, análise retornando texto
   coerente, erro tratável quando a chave da API estiver ausente/inválida,
   e a mensagem de "sem dado suficiente" quando o horizonte não tiver
   nenhuma transação.

## Skills relacionadas

- `.agents/skills/arquitetura/` — chamada externa via Route Handler,
  nunca client-side.
- `.agents/skills/seguranca/` — `ANTHROPIC_API_KEY` só em variável de
  ambiente do servidor.
- `.agents/skills/tecnologias/tanstack/` — `useMutation` para o botão de
  análise.
- `.agents/skills/projecao-financeira/` — `buscarResumoMensal` é a única
  fonte de dado consumida por esta spec, sem alterar sua lógica de
  cálculo.
- Skill `claude-api` (carregada nesta sessão) — referência de
  implementação do SDK Anthropic: model IDs, thinking adaptativo, erros
  tipados, autenticação via variável de ambiente.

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
