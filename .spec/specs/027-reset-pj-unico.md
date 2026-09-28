# Spec 027 — Reset de escopo para PJ único-usuário

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia.

| Campo | Valor |
|-------|-------|
| ID | 027 |
| Slug | `reset-pj-unico` |
| Status | Rascunho |
| Criada em | 2026-07-31 |
| Atualizada em | 2026-07-31 |
| Responsável | Usuário (dono do produto) |

## Objetivo

Reduzir o Guardadinho, na branch de produção (`main`), a um app de uso pessoal para um
único usuário (o dono do produto) com renda exclusivamente PJ (nota fiscal/PJ (ME)) —
removendo o cadastro público e os módulos que não fazem parte desse perfil (fontes de
renda MEI/CLT/Outro e Simulação de Compras), preservando integralmente esse código numa
branch separada (`multi-renda`) para retomada futura.

## Contexto

O PRD registra, na ADR-003, a abertura do cadastro público para acomodar uma segunda
usuária real (Pâmela) e, nas specs 009, 012 e 024, a expansão do produto para tipos de
renda além de PJ (CLT, MEI, Outro) e para simulação de compras fracionadas. O dono do
produto decidiu voltar a usar o app sozinho e concentrar o desenvolvimento imediato só
no fluxo PJ, sem descartar o trabalho já feito nos outros módulos. Por isso este reset
**move** (não apaga do histórico do projeto) essas features para uma branch própria,
enquanto a branch de produção fica enxuta e volta a ser de uso único.

Diferente das demais specs do repositório, esta descreve tanto um comportamento
resultante (o que o app faz/deixa de fazer depois) quanto uma **migração pontual e
destrutiva** de dados já existentes em produção — ambos os aspectos estão cobertos nas
seções abaixo.

## Escopo

**Dentro do escopo**
- Criação da branch `multi-renda` a partir do estado atual de `main` (HEAD anterior a
  qualquer alteração desta spec), preservando código e specs das features movidas.
- Remoção completa, em `main`, do cadastro público: rota `/signup`, rota
  `/signup/confirm-email`, endpoint `POST /api/auth/signup` e qualquer link para eles
  (ex.: na tela de login).
- Remoção completa, em `main`, do CRUD/telas/schemas/lógica de fontes de renda tipo
  MEI, Outro e CLT (specs 012 e 024) — restando só `nota_fiscal` (rótulo "PJ (ME)",
  ADR-085 do PRD).
- Remoção completa, em `main`, da Simulação de Compras (rota `/compras`, endpoint
  `POST /api/compras/simular`, hook e item de navegação) — mantendo intacto o restante
  da spec 009 (CRUD de Dívidas, quitação antecipada, dashboard dívidas vs. recorrentes).
- Exclusão definitiva, no banco usado por `main`:
  - da conta de autenticação e de todos os dados de qualquer usuário que não seja o
    dono do produto;
  - dos registros de fonte de renda tipo mei/outro/clt e das transações vinculadas a
    eles, inclusive as do próprio dono, se houver;
  - das categorias que ficarem sem nenhum vínculo após as duas exclusões acima.
- Ajuste de schema em `income_sources` para restringir `tipo` só a `nota_fiscal`.

**Fora do escopo**
- Qualquer alteração em Dívidas (CRUD, quitação antecipada, dashboard dívidas vs.
  recorrentes), Transações, Projeções, Simulador de Cenários, Categorias (CRUD e
  criação on-demand), Configuração tributária/pró-labore e Dashboard — permanecem
  exatamente como estão hoje.
- Alteração das RLS policies ou do modelo `user_id` — continuam existindo tecnicamente
  como já são, apenas com um único usuário real utilizando-as.
- Alteração da configuração do projeto Supabase fora do código (ex.: desabilitar
  cadastro público no painel do Supabase) — decisão explícita de manter fora desta
  spec.
- Remoção das colunas `income_sources.valor_liquido` e `transactions.fonte_tipo` do
  schema — ambas permanecem no banco sem uso ativo (ver ADR-003 desta spec).
- Qualquer desenvolvimento novo na branch `multi-renda` além de recebê-la como cópia
  fiel do estado atual — retomar/evoluir essas features é spec futura, própria da
  branch `multi-renda`.
- Atualização do `.spec/prd.md` refletindo o novo escopo de produto — acontece depois,
  fora deste fluxo (via `sdd-exec`/`sdd-enhance`), não nesta spec.
- Alteração da configuração de deploy na Vercel (a branch de deploy continua sendo
  `main`).

## Histórias de usuário

- **HU01** — Como dono do produto, quero que o cadastro público deixe de existir em
  produção, para que só a minha conta tenha acesso ao app.
- **HU02** — Como dono do produto, quero que só a fonte de renda tipo PJ (nota fiscal)
  continue disponível para cadastro, para que o app fique focado no meu perfil real de
  faturamento.
- **HU03** — Como dono do produto, quero que a Simulação de Compras deixe de existir na
  branch de produção, para reduzir a superfície do app ao que realmente uso hoje.
- **HU04** — Como dono do produto, quero que os dados de outros usuários que testaram o
  app sejam apagados por completo do banco de produção, para que ele reflita só a minha
  conta.
- **HU05** — Como dono do produto, quero que os registros de renda MEI/Outro/CLT
  (inclusive os meus, se existirem) sejam apagados do banco, para que não sobre dado
  órfão de um tipo de renda que deixou de existir no app.
- **HU06** — Como dono do produto, quero que o código completo de antes do reset
  continue disponível numa branch separada, para retomar o desenvolvimento de
  multi-renda e Compras no futuro sem perder o trabalho já feito.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Dono do produto | Único usuário real de `main` após o reset; aprova e executa a migração destrutiva |
| Usuários de teste pré-existentes (ex.: Pâmela) | Têm conta e todos os dados removidos de `main`; deixam de existir nessa branch (continuam existindo só como histórico em `multi-renda`, sem dado novo) |
| Mantenedor do repositório | O próprio dono, agindo como desenvolvedor: cria a branch `multi-renda`, remove código de `main` e executa o script de migração |

## Requisitos Funcionais (EARS)

- **RF01** (HU01) — O sistema NÃO DEVE expor nenhuma rota de cadastro público
  (`/signup`, `/signup/confirm-email`, `/api/auth/signup`) em `main` após o reset.
  _(ubíquo)_
- **RF02** (HU01) — SE uma requisição chegar a qualquer rota de cadastro removida,
  ENTÃO o sistema DEVE responder como rota inexistente (404), sem expor nenhum
  comportamento de autenticação. _(indesejado)_
- **RF03** (HU02) — O sistema DEVE permitir cadastro de fonte de renda somente do tipo
  `nota_fiscal` (rótulo "PJ (ME)"). _(ubíquo)_
- **RF04** (HU02) — SE uma requisição tentar criar ou editar uma fonte de renda com
  tipo `mei`, `outro` ou `clt`, ENTÃO o sistema DEVE recusar a operação como entrada
  inválida. _(indesejado)_
- **RF05** (HU03) — O sistema NÃO DEVE expor nenhuma rota, item de navegação ou
  endpoint de Simulação de Compras em `main` após o reset. _(ubíquo)_
- **RF06** (HU04) — QUANDO o reset for executado, o sistema DEVE remover
  permanentemente, do banco usado por `main`, a conta de autenticação e todos os
  registros de domínio (categorias, regras recorrentes, dívidas, fontes de renda,
  configuração tributária, transações, configuração de reserva, cenários e alterações
  do simulador, auditoria) de qualquer usuário que não seja o dono do produto.
  _(evento)_
- **RF07** (HU05) — QUANDO o reset for executado, o sistema DEVE remover
  permanentemente todos os registros de `income_sources` com tipo `mei`, `outro` ou
  `clt`, e todas as `transactions` vinculadas a eles (via `income_source_id` ou
  `fonte_tipo`), para qualquer usuário remanescente. _(evento)_
- **RF08** (HU05) — QUANDO o reset for executado, o sistema DEVE remover
  permanentemente qualquer categoria que, após as exclusões de RF06/RF07, não estiver
  mais referenciada por nenhuma regra recorrente, dívida, fonte de renda ou transação.
  _(evento)_
- **RF09** (HU06) — O sistema DEVE preservar, numa branch git dedicada (`multi-renda`)
  criada a partir do estado de `main` imediatamente anterior ao primeiro commit de
  remoção desta spec, todo o código e as specs das features removidas (fontes de renda
  mei/outro/clt, Simulação de Compras, cadastro público). _(ubíquo)_
- **RF10** (HU02) — O sistema DEVE continuar aceitando fonte de renda `nota_fiscal` nos
  modos fixo e variável, sem alteração de comportamento em relação ao já existente
  (RF03/RF04 do PRD). _(ubíquo)_
- **RF11** (HU02) — O sistema DEVE manter inalterado o comportamento do Simulador de
  Cenários, incluindo os quatro tipos de alteração (`nova_divida`, `quitacao_divida`,
  `informar_renda`, `item_generico`); a alteração `informar_renda` passa a só admitir
  referência a fontes de renda `nota_fiscal`, como consequência direta de RF03, sem
  mudança na estrutura da alteração em si. _(ubíquo)_
- **RF12** (HU02) — O sistema DEVE tratar toda transação de receita como `nota_fiscal`
  para fins de cálculo de valor líquido, sem branch de código para mei/outro/clt, mesmo
  que a coluna `fonte_tipo` permaneça no schema com valores históricos desses tipos até
  a execução de RF07. _(ubíquo)_

## Requisitos Não-Funcionais

- **RNF01** — A remoção de dados de outros usuários e de registros mei/outro/clt
  (RF06/RF07/RF08) DEVE ser executada dentro de uma única transação SQL (`BEGIN`/
  `COMMIT`) por execução do script de migração, permitindo `ROLLBACK` completo se algo
  divergir do esperado antes da confirmação final.
- **RNF02** — A execução de RF06/RF07/RF08 (exclusão definitiva e irreversível) DEVE
  ser precedida de confirmação explícita do dono do produto, na mesma sessão de
  execução, distinta da aprovação desta spec — alinhado à Restrição "Execução da IA" do
  PRD.
- **RNF03** — A branch `multi-renda` (RF09) DEVE ser criada e enviada ao remoto antes
  de qualquer commit em `main` que remova código das features desta spec, garantindo
  que nenhum código seja perdido em nenhum momento da execução.
- **RNF04** — Toda validação de entrada alterada por esta spec (RF04) DEVE continuar
  usando zod como única camada de validação, sem exceção (RNF02 do PRD).

## Design técnico

A execução tem duas frentes independentes, que devem ocorrer nesta ordem:

1. **Snapshot em branch** — criar `multi-renda` a partir do HEAD atual de `main` (sem
   nenhuma alteração) e enviá-la ao remoto antes de qualquer outro passo. Isso garante
   que a remoção subsequente em `main` nunca corre risco de perda de código.
2. **Remoção de código em `main`** — eliminar, por camada técnica (consistente com a
   organização já usada no projeto, `.agents/skills/arquitetura/`):
   - Rotas/páginas: `/signup`, `/signup/confirm-email`, `/compras`.
   - Route Handlers: `POST /api/auth/signup`, `POST /api/compras/simular`.
   - Componentes/hooks: formulário e tabela de fonte de renda (restringidos a
     nota_fiscal), hook de compras, item de sidebar de Compras.
   - Schemas zod (`fonte-renda.schema.ts`, `projecao.schema.ts`, `simulador.schema.ts`,
     `transacao.schema.ts`): remoção das variantes de validação para mei/outro/clt.
   - Actions (`materializar-projecao.ts`, `receita-em-massa.ts`, `transacoes.ts`):
     remoção dos branches condicionais a esses tipos, mantendo só o caminho
     `nota_fiscal`.
   - Ajuste da constraint de `income_sources.tipo` para aceitar só `'nota_fiscal'`.
3. **Migração de dados** — script SQL avulso, executado manualmente pelo dono do
   produto dentro de uma transação (RNF01), cobrindo, nesta ordem: (a) identificação e
   remoção de contas/dados de usuários diferentes do dono (RF06); (b) remoção de
   `income_sources`/`transactions` mei/outro/clt remanescentes (RF07); (c) remoção de
   categorias órfãs resultantes (RF08); (d) aplicação da constraint de `tipo` em
   `income_sources`.

Nenhuma função RPC nova é criada para a migração de dados — diferente do padrão usado
em specs anteriores para operações recorrentes do app (ADR-057/ADR-080 do PRD), esta é
uma operação de uma única execução, não um caminho de escrita do produto (ver ADR-002
desta spec).

### Contratos (API / dados)

- **Rotas removidas de `main`:** `GET /signup`, `GET /signup/confirm-email`,
  `POST /api/auth/signup`, `GET /compras`, `POST /api/compras/simular`.
- **`income_sources.tipo`:** domínio de valores efetivo passa a admitir só
  `'nota_fiscal'`; nenhuma linha com `mei`/`outro`/`clt` deve restar após a migração.
- **`transactions.fonte_tipo`:** coluna mantida no schema; após a migração, só existem
  valores `'nota_fiscal'` ou `null` (histórico anterior à ADR-054 do PRD); o código deixa
  de ler/gravar qualquer outro valor.
- **`income_sources.valor_liquido`:** coluna mantida no schema, sem uso ativo em
  `main` (só era usada pelos tipos removidos).
- Nenhum contrato de Simulador (`/api/simulador/*`), Transações (`/api/transacoes/*`),
  Projeção (`/api/projecao`), Dívidas (`/api/dividas/*`), Categorias
  (`/api/categorias/*`) ou Configuração tributária (`/api/configuracao-tributaria`)
  muda nesta spec.

### Integrações externas

Nenhuma integração nova. Supabase Auth e Postgres continuam sendo os únicos serviços
externos envolvidos; a configuração do projeto Supabase (painel) não é alterada por
esta spec (decisão explícita, ver Escopo → Fora do escopo).

## Dependências

- Specs 003 e 004 (fontes de renda e configuração tributária/pró-labore) — base do
  fluxo `nota_fiscal` que permanece.
- Spec 009 (dívidas e compras) — só a parte de Compras é removida; Dívidas depende de
  continuar intacta.
- Specs 012 e 024 (fontes de renda CLT/Outro/MEI) — integralmente revertidas em `main`.
- Spec 020 (cadastro e recuperação de senha) — login, esqueci-senha, redefinir senha e
  conta permanecem; só a parte de cadastro público é revertida.
- Spec 025 (simulador de cenários) e seus bugfixes (ADR-101/102/103 do PRD) — devem
  continuar funcionando sem alteração de comportamento observável.
- Acesso administrativo ao projeto Supabase (SQL Editor ou client com service role)
  para executar a migração destrutiva de dados.

## Decisões técnicas (ADRs)

### ADR-001 — Branch `multi-renda` criada por snapshot antes da remoção (atende: RF09)
- **Contexto:** era preciso decidir entre remover o código primeiro e recuperá-lo
  depois pelo histórico do git, ou criar a branch de preservação antes de qualquer
  remoção.
- **Decisão:** `multi-renda` é criada a partir do HEAD atual de `main` e enviada ao
  remoto antes de qualquer commit de remoção; `main` só recebe os commits de remoção
  depois que a branch nova já existe remotamente.
- **Motivo:** elimina o risco de esquecer de recuperar algo do histórico depois de já
  ter removido; a branch nova nasce como cópia fiel e íntegra do estado funcional
  atual, sem depender de reconstrução posterior via `git log`/`git revert`.
- **Consequências:** `multi-renda` fica temporariamente idêntica a `main` até receber
  desenvolvimento próprio — sem consequência negativa.

### ADR-002 — Exclusão de dados via script SQL avulso, sem função RPC dedicada (atende: RF06, RF07, RF08)
- **Contexto:** specs anteriores (013, 023 do PRD) criaram funções RPC para garantir
  atomicidade em operações multi-tabela que fazem parte do fluxo normal e recorrente do
  app.
- **Decisão:** a exclusão de contas/dados de outros usuários e de registros
  mei/outro/clt é feita por um script SQL executado manualmente uma única vez, dentro
  de uma transação (`BEGIN`/`COMMIT`), não por uma função RPC persistida no banco.
- **Motivo:** decisão explícita do usuário — é uma operação de migração pontual (roda
  uma vez), não um caminho de escrita recorrente do produto; criar uma função
  permanente para algo que nunca mais será chamado depois do reset seria complexidade
  não justificada (gate de simplicidade).
- **Consequências:** se um novo usuário de teste aparecer no futuro e precisar do mesmo
  tipo de limpeza, o script precisa ser reescrito/reexecutado manualmente — aceitável
  dado o caráter único desta operação.

### ADR-003 — Colunas `income_sources.valor_liquido` e `transactions.fonte_tipo` permanecem no schema sem uso ativo (atende: RF03, RF12)
- **Contexto:** ambas as colunas existem só por causa de mei/outro/clt (ADR-052 e
  ADR-054 do PRD); removê-las simplificaria o schema de `main`, mas tornaria mais
  custosa uma eventual reconciliação futura com `multi-renda`.
- **Decisão:** manter as duas colunas no banco de `main` sem `DROP`; só a lógica de
  código que as usa para tipos diferentes de `nota_fiscal` é removida.
- **Motivo:** decisão explícita do usuário — menor risco de mexer no schema de
  `transactions` (que deveria continuar "igual" por instrução direta) e facilita um
  merge futuro vindo de `multi-renda` sem precisar recriar colunas.
- **Consequências:** o schema de `main` carrega duas colunas hoje inertes (sempre
  `null`/`'nota_fiscal'`) — custo aceito frente ao benefício de reconciliação futura.

### ADR-004 — Cadastro público removido do código, sem alteração na configuração do Supabase (atende: RF01, RF02)
- **Contexto:** era preciso decidir se o bloqueio de novos cadastros também mexe na
  configuração de Auth do projeto Supabase (fora do código), ou só no código do app.
- **Decisão:** só a rota/UI/API de cadastro são removidas do código de `main`; a
  configuração do painel do Supabase (ex.: "Enable email signups") não é alterada
  nesta spec.
- **Motivo:** decisão explícita do usuário — reduzir a superfície de código já é
  suficiente para o caso de uso atual (uso pessoal, sem tráfego externo relevante).
- **Consequências:** tecnicamente, alguém com acesso direto à API do Supabase (fora da
  UI do app) ainda poderia se cadastrar — risco aceito explicitamente pelo usuário.

### ADR-005 — `income_sources.tipo` restrito via constraint a `nota_fiscal`, coluna não removida (atende: RF03, RF04)
- **Contexto:** com só um tipo de fonte de renda restando, a coluna `tipo` poderia
  virar redundante e ser removida.
- **Decisão:** manter a coluna `tipo`, restringindo a constraint/CHECK para aceitar só
  `'nota_fiscal'`.
- **Motivo:** menor mudança de schema possível; mantém compatibilidade estrutural com
  `multi-renda`, que continua usando o enum completo, sem exigir recriar a coluna numa
  reconciliação futura.
- **Consequências:** nenhuma relevante — a coluna continua existindo, só com o domínio
  de valores reduzido.

### ADR-006 — Categorias órfãs removidas automaticamente como parte do reset (atende: RF08)
- **Contexto:** o produto trata categorias como CRUD manual do usuário (ADR-002 do
  PRD), sem exclusão automática por efeito colateral de outras operações.
- **Decisão:** só para esta migração pontual, categorias que ficarem sem nenhum vínculo
  após RF06/RF07 são removidas automaticamente pelo mesmo script de migração.
- **Motivo:** decisão explícita do usuário — evita deixar categorias de mei/outro/clt
  (ou de usuários removidos) que nunca mais seriam usadas, sem exigir limpeza manual
  depois do reset.
- **Consequências:** se uma categoria órfã fosse na verdade reaproveitada manualmente no
  futuro, precisaria ser recriada — risco aceito, dado o baixo custo de recriar uma
  categoria (CRUD simples já existente).

## Riscos e trade-offs

- **Risco:** a exclusão de contas/dados de outros usuários (RF06) é irreversível — um
  `user_id` incluído por engano na lista de exclusão não tem recuperação depois do
  `COMMIT`. → **Mitigação:** RNF01 (transação com possibilidade de `ROLLBACK`) + RNF02
  (confirmação explícita da lista exata de contas a excluir, na mesma sessão de
  execução, antes do `COMMIT` final).
- **Risco:** divergência crescente entre `main` e `multi-renda` ao longo do tempo,
  tornando um merge futuro cada vez mais custoso. → **Mitigação:** nenhuma nesta spec —
  aceito como trade-off do modelo de duas branches (ADR-001); reconciliar as branches,
  se necessário, é decisão de uma spec futura.
- **Risco:** dependências de `package.json` usadas só pelos módulos removidos (ex.: algo
  exclusivo da tela de Compras) podem ficar órfãs, aumentando o bundle sem necessidade.
  → **Mitigação:** passo dedicado no Plano de implementação para checar e remover
  dependências exclusivas dos módulos removidos.
- **Risco:** sem testes automatizados no projeto (Restrição do PRD), remover branches de
  código em arquivos compartilhados (schemas, actions de materialização/transações) pode
  introduzir regressão silenciosa nos fluxos que devem continuar iguais (`nota_fiscal`,
  Simulador, Transações, Projeções). → **Mitigação:** revisão manual arquivo por
  arquivo + lint/typecheck (hook de pré-commit, RNF04 do PRD) + verificação manual dos
  fluxos críticos antes de considerar a spec concluída.

## Critérios de aceitação

- [ ] (RF01) Nenhuma rota `/signup`, `/signup/confirm-email` ou `/api/auth/signup` DEVE
      existir em `main` após o reset.
- [ ] (RF02) QUANDO uma requisição chegar a uma dessas rotas removidas, o sistema DEVE
      responder como rota inexistente (404).
- [ ] (RF03) O formulário de fonte de renda DEVE oferecer somente o tipo `nota_fiscal`
      (rótulo "PJ (ME)") como opção.
- [ ] (RF04) SE uma requisição tentar criar/editar uma fonte de renda com tipo `mei`,
      `outro` ou `clt`, ENTÃO o sistema DEVE recusar a operação com erro de validação.
- [ ] (RF05) Nenhuma rota, item de sidebar ou endpoint de Compras DEVE existir em `main`
      após o reset.
- [ ] (RF06) Após a execução do reset, uma consulta a `auth.users` DEVE retornar
      somente a conta do dono do produto.
- [ ] (RF07) Após a execução do reset, uma consulta a `income_sources` e a
      `transactions` DEVE retornar zero linhas com tipo/`fonte_tipo` `mei`, `outro` ou
      `clt`.
- [ ] (RF08) Após a execução do reset, nenhuma categoria sem vínculo em
      `recurring_rules`/`dividas`/`income_sources`/`transactions` DEVE permanecer na
      tabela `categories`.
- [ ] (RF09) A branch `multi-renda` DEVE existir no remoto, contendo o código e as
      specs das features removidas, criada a partir do commit imediatamente anterior ao
      primeiro commit de remoção em `main`.
- [ ] (RF10, RF11, RF12) Gerar projeção, confirmar pagamento de receita `nota_fiscal`,
      editar em massa, e o Simulador de Cenários (os quatro tipos de alteração) DEVEM
      continuar funcionando sem alteração de comportamento observável em relação ao
      estado anterior a esta spec.

## Plano de implementação

1. Confirmar com o dono do produto a lista exata de `user_id`/emails a excluir (todos
   exceto o dele) imediatamente antes da execução da migração de dados.
2. Criar a branch `multi-renda` a partir do HEAD atual de `main` e enviá-la ao remoto,
   sem nenhuma alteração de código — snapshot puro (RF09).
3. Em `main`: remover rotas/UI/API de cadastro público (`/signup`,
   `/signup/confirm-email`, `/api/auth/signup`) e qualquer link para elas na tela de
   login (RF01/RF02).
4. Em `main`: remover rota, endpoint, hook e item de sidebar de Simulação de Compras,
   preservando o restante da spec 009 (Dívidas, quitação antecipada) (RF05).
5. Em `main`: remover as opções `mei`/`outro`/`clt` de formulários, tabelas, schemas
   zod e lógica condicional em materialização, edição em massa, transações e simulador
   — restando só o caminho `nota_fiscal` (RF03/RF04/RF10/RF11/RF12).
6. Em `main`: ajustar a constraint de `income_sources.tipo` para aceitar só
   `'nota_fiscal'` (RF03, ADR-005).
7. Escrever e revisar o script SQL de migração de dados (dentro de uma transação):
   exclusão de contas/dados de outros usuários (RF06); exclusão de
   `income_sources`/`transactions` mei/outro/clt remanescentes (RF07); exclusão de
   categorias órfãs resultantes (RF08).
8. Executar o script de migração após a confirmação do passo 1, validar o resultado
   antes do `COMMIT` final (RNF01/RNF02).
9. Checar `package.json` por dependências exclusivas dos módulos removidos e removê-las
   se não usadas em mais nada.
10. Rodar lint/typecheck (hook de pré-commit) e verificar manualmente os fluxos que
    continuam (gerar projeção, confirmar pagamento, edição em massa, dashboard,
    simulador de cenários) antes de considerar o reset concluído.

## Skills relacionadas

- `.agents/skills/database/` — ajuste de constraint em `income_sources` e exclusão de
  dados em múltiplas tabelas relacionadas.
- `.agents/skills/seguranca/` — remoção de fluxo de autenticação (cadastro público) e
  RLS/`user_id` remanescente com um único usuário real.
- `.agents/skills/arquitetura/` — remoção de rotas/Route Handlers e organização por
  tipo técnico ao remover código (`lib/schemas`, `lib/actions`, `app/api`).
- `.agents/skills/projecao-financeira/` — ajuste da materialização e do cálculo de
  valor líquido para remover os caminhos mei/outro/clt sem quebrar `nota_fiscal`.
- `.agents/skills/convencoes/` — nomenclatura ao simplificar schemas/enums existentes.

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
