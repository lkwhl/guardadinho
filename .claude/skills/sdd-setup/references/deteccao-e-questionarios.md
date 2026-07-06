# Detecção do projeto e questionários (Fase 0 e Fase 1)

Material de apoio **obrigatório** para as Fases 0 e 1 do `SKILL.md`. Leia **na
íntegra** antes de inspecionar o repositório e antes de formular a primeira pergunta.

## Regra de ouro

**Perguntar é o trabalho principal da Fase 1; gerar arquivos é consequência das
respostas.** Se você está criando `prd.md`, `AGENTS.md` ou skills antes da Rodada 7,
está violando o fluxo.

O modo depende do tipo de projeto:

| | Greenfield | Brownfield |
|---|------------|------------|
| Perguntas | Todas as lacunas, via questionário completo | **Somente** itens **incertos** |
| Mínimo por rodada | 8 perguntas substantivas | Não há mínimo — evite perguntas redundantes |
| Detecção | Não aplicável | Fonte de itens **certos** (com citação) |
| Rodada 7 | Confirmação do resumo | **Sempre** — confirmação do resumo |

Regras comuns:

- **Proibido** avançar para a Fase 2 (scaffold) antes da Rodada 7 com confirmação explícita.
- Itens ★ **incertos** bloqueiam até resposta. Itens ★ **certos** (brownfield) não exigem
  pergunta.
- Use **múltipla escolha** (`AskQuestion`) quando houver alternativas finitas.
- **Proibido** tratar item incerto como certo ou preencher ★ por suposição.

### Critério de certeza (brownfield)

Antes de perguntar, classifique cada item do questionário:

**Certo — não perguntar** quando houver evidência **unívoca** no repositório:

- Valor explícito em manifesto ou config (ex.: `"packageManager": "pnpm"` em
  `package.json`, versão em `engines`).
- Lockfile único coerente com o manifesto (ex.: `pnpm-lock.yaml` + scripts `pnpm`).
- Padrão estrutural consistente e repetido no código (ex.: camadas em >10 arquivos
  sem exceção relevante).
- Documentação existente clara e sem contradição (`README`, `.spec/prd.md`, `docs/`).
- Scripts de lint/test/types declarados em manifesto e invocáveis sem ambiguidade.

**Incerto — perguntar** quando:

- Sinais **conflitantes** (dois lockfiles, README desatualizado vs. código).
- Inferência por **amostra pequena** ou convenção implícita não documentada.
- Decisão de **produto/negócio** ausente ou vaga no repo (objetivo, escopo).
- Preferência do **time** não codificada (anti-padrões, rigor da constituição, adoção).
- **Segurança/compliance** não evidenciada no código.
- `.spec/` ou `.agents/` já existem — o que preservar, mesclar ou sobrescrever.

### Perguntas sempre obrigatórias (greenfield e brownfield)

Estas duas decisões **sempre** exigem pergunta explícita — detecção só contextualiza,
nunca substitui:

| Pergunta | Rodada | Se já existir no repo (brownfield) |
|----------|--------|-----------------------------------|
| Deseja **Dockerfile** no projeto? | 2 | Informe o path detectado e pergunte se mantém/adota como padrão |
| Deseja **testes unitários** no projeto? | 5 | Informe runner detectado e pergunte se é requisito oficial do SDD |

---

## Índice

- [Fase 0 — Sinais a detectar](#fase-0)
- [Fluxo de rodadas (greenfield e brownfield)](#fluxo-de-rodadas)
- [Rodada 1 — Produto e visão](#rodada-1)
- [Rodada 2 — Stack e infraestrutura](#rodada-2)
- [Rodada 3 — Arquitetura e convenções](#rodada-3)
- [Rodada 4 — Segurança, compliance e restrições](#rodada-4)
- [Rodada 5 — Qualidade, hooks e fluxo de trabalho](#rodada-5)
- [Rodada 6 — Skills, constituição e adoção](#rodada-6)
- [Rodada 7 — Confirmação final](#rodada-7)
- [Mapa de conteúdo por camada](#mapa-de-conteudo)

---

## Fase 0

### Sinais a detectar antes de perguntar

Inspecione com as ferramentas de leitura/busca. **Nada abaixo substitui a Fase 1.**

| Sinal | Onde olhar | O que **sugere** (classificar certo/incerto) |
|-------|-----------|-----------------------------------------------|
| Dependências e versões | `package.json`, `composer.json`, `pyproject.toml`, `go.mod`, `pom.xml`, `Gemfile` | linguagem, framework, gerenciador |
| Estrutura de pastas | `src/`, `app/`, `packages/`, `modules/` | estilo arquitetural |
| Lint/format/test | `.eslintrc`, `biome.json`, `ruff.toml`, `phpstan.neon`, scripts dos manifestos | comandos do hook |
| Convenções | código existente, migrations | nomenclatura, padrões |
| Produto | `README`, `docs/` | objetivo e escopo (raramente completo) |
| SDD prévio | `AGENTS.md`, `.spec/`, `.agents/` | nunca sobrescrever sem confirmação |

Classifique:

- **Greenfield** — sem código de aplicação relevante (só `README`/git inicial).
- **Brownfield** — há código, manifestos ou histórico Git significativo.

**Brownfield — mensagem obrigatória antes da Fase 1:** publique um **relatório de
detecção** com colunas: `sinal | valor | arquivo fonte | certeza (alta/baixa)`.
- **Certeza alta** → entra no resumo da Rodada 7 como fato, **sem pergunta**.
- **Certeza baixa** → vira pergunta na rodada temática correspondente.
Não pule para scaffold.

---

## Fluxo de rodadas

| Rodada | Tema | Greenfield | Brownfield |
|--------|------|------------|------------|
| 0 | Relatório de detecção | — | ★ obrigatório |
| 1 | Produto e visão | ★ questionário completo | ★ só incertezas |
| 2 | Stack e infraestrutura | ★ questionário completo | ★ só incertezas |
| 3 | Arquitetura e convenções | ★ questionário completo | ★ só incertezas |
| 4 | Segurança, compliance e restrições | ★ questionário completo | ★ só incertezas |
| 5 | Qualidade, hooks e fluxo | ★ questionário completo | ★ só incertezas |
| 6 | Skills, constituição e adoção | ★ questionário completo | ★ só incertezas |
| 7 | Confirmação final | ★ | ★ sempre |

**Brownfield:** rodada 1–6 **dispensável** se todos os ★ daquele tema estiverem com
certeza alta. Mesmo assim, percorra o checklist mentalmente — não pule por preguiça.

---

## Rodada 1 — Produto e visão ★

1. ★ Qual o **objetivo do produto** em uma frase? Que problema resolve?
2. ★ Para **quem** (persona principal)? Qual dor específica?
3. Quais **personas/atores secundários** existem (admin, suporte, integrador)?
4. O que está **dentro do escopo** do produto nesta fase?
5. O que está **explicitamente fora** do escopo (anti-objetivos)?
6. Existe **roadmap** ou prioridade entre módulos? Qual o primeiro módulo crítico?
7. Modelo de negócio impacta o software? (B2B, B2C, marketplace, interno)
8. Há **requisitos regulatórios** de produto (LGPD, HIPAA, PCI, SOX)?
9. Qual o **nível de maturidade** esperado do SDD? (MVP enxuto vs. documentação completa)
10. (Brownfield, só se incerto) O objetivo em README/docs está **claro e suficiente**?
    Se vago ou ausente → pergunte. Se explícito → certo, cite o trecho.
11. (Só se incerto) Quem **aprova** requisitos e desempata escopo no time?

**Gate:** objetivo + escopo dentro/fora.

---

## Rodada 2 — Stack e infraestrutura ★

1. ★ **Linguagem(ns)** e versão exata suportada em produção.
2. ★ **Framework(s)** principal(is) e versão.
3. ★ **Gerenciador de pacotes** (TS/JS: confirmar pnpm/npm/yarn; Python: pip/uv/poetry).
4. ★ **Banco(s) de dados** e ORM/driver (se houver).
5. Onde roda em **produção**? (VPS, Kubernetes, Vercel, Lambda, on-prem)
6. ★ **Deseja Dockerfile** no projeto? (sim/não)
   - Se **sim**: alvo (só app, app + banco, multi-stage, dev + prod separados)?
   - Se **sim** e brownfield com `Dockerfile` existente: manter, revisar ou substituir?
   - Se **não**: deploy previsto sem container (bare metal, PaaS serverless, outro)?
7. Há **docker-compose** ou orquestração além do Dockerfile? (opcional se resposta 6 = não)
8. Serviços auxiliares: Redis, filas (SQS, Rabbit), Elasticsearch, object storage?
9. **Ambientes**: local, staging, produção — quantos e quem provisiona?
10. CI/CD existente ou desejado? (GitHub Actions, GitLab CI, outro)
11. Monorepo ou polyrepo? Ferramenta (Turborepo, Nx, workspaces)?
12. (Brownfield, só se incerto) Versão ou uso real **diverge** do manifesto/código?
13. (Só se incerto) Há **stack legada** que a IA deve tratar como read-only?

**Gate:** linguagem, framework, gerenciador, banco (ou "sem banco") e decisão sobre
**Dockerfile** (sim/não) confirmados.

---

## Rodada 3 — Arquitetura e convenções ★

1. ★ Estilo arquitetural **oficial** (MVC, hexagonal, clean, modular monolith, microservices).
2. ★ Estrutura de pastas **canônica** (onde vive domínio, infra, UI, testes).
3. Convenção de **nomenclatura** (tabelas, classes, arquivos, branches).
4. Padrão de **camadas** e direção de dependência (quem importa quem).
5. Como modelar **erros** (exceções tipadas, Result, códigos HTTP)?
6. **Logging** estruturado: biblioteca, campos obrigatórios, níveis por ambiente.
7. **Configuração**: env vars, secrets, validação na inicialização.
8. **Internacionalização** e fuso horário — padrão do projeto.
9. Padrão de **API** (REST versionado, GraphQL, tRPC, RPC interno).
10. (Brownfield, só se incerto) Quais padrões do código são **lei** vs. **dívida a não
    replicar**? Se o padrão é uniforme no repo → certo, documente com exemplos de path.
11. Convenção de **commits** e branches (Conventional Commits, trunk-based, GitFlow)?
12. Documentação de API (OpenAPI, comentários, nenhuma)?

**Gate:** arquitetura + estrutura de pastas + tratamento de erros definidos.

---

## Rodada 4 — Segurança, compliance e restrições ★

1. ★ Modelo de **autenticação** (sessão, JWT, OAuth, API key, SSO).
2. ★ Modelo de **autorização** (RBAC, ABAC, ACL por recurso).
3. Dados **pessoais/sensíveis** tratados? Base legal e retenção (LGPD).
4. Requisitos **OWASP** prioritários para este produto.
5. Política de **segredos** (onde armazenar, rotação, proibido no repo).
6. **CORS**, CSP e headers de segurança — há padrão mandatório?
7. Rate limiting e proteção anti-abuso — escopo global ou por endpoint?
8. Auditoria: o que deve ser **registrado** (quem fez o quê, quando)?
9. Restrições de **performance** globais (latência máxima, throughput)?
10. Restrições de **custo** (cloud budget, limite de serviços pagos)?
11. Prazos ou **restrições contratuais** que afetam decisões técnicas?
12. Há zonas **air-gapped** ou clientes sem internet?

**Gate:** autenticação + autorização + tratamento de dados sensíveis (ou N/A explícito).

---

## Rodada 5 — Qualidade, hooks e fluxo de trabalho ★

1. ★ **Deseja testes unitários** no projeto? (sim/não) — **sempre perguntar**
   - Se **sim**: runner (Jest, Vitest, PHPUnit, pytest, outro), pasta canônica (`tests/`,
     `__tests__/`, colocated) e se entram no hook pré-commit.
   - Se **não**: confirmar que testes só serão criados mediante solicitação explícita.
   - Brownfield: cite runner/config detectados (ex.: `vitest.config.ts`) ao perguntar.
2. ★ Ferramentas de **lint** e comando exato (ex.: `pnpm lint`).
3. ★ Ferramentas de **formatação** e comando (ex.: `pnpm format:check`).
4. ★ **Type-check** ou análise estática equivalente e comando.
5. (Só se testes unitários = sim) Comando exato de **testes unitários** no CI/hook.
6. O hook pré-commit deve **bloquear** commit ou apenas avisar inicialmente?
7. (Só se testes unitários = sim) Há **cobertura mínima** exigida? Qual ferramenta mede?
8. Política para **testes e2e** (Playwright, Cypress) — obrigatório no hook?
9. Revisão de código: PR obrigatório, quantos aprovadores?
10. O que a IA **nunca** deve executar sem pedido (dev server, deploy, migração prod)?
11. Idioma e tom das **mensagens** geradas pela IA (pt-BR, en-US)?
12. (Brownfield, só se incerto) Comandos nos manifestos estão **incompletos ou ambíguos**?
13. (Só se incerto) **pre-commit** existente (husky, lefthook)? Substituir ou integrar?

**Gate:** decisão sobre **testes unitários** (sim/não) confirmada; lint, format e
types com comandos exatos; se testes = sim, runner e comando definidos (ou plano
explícito pós-setup).

---

## Rodada 6 — Skills, constituição e adoção ★

1. ★ Quais **skills de domínio** gerar além do pacote base (arquitetura, convencoes,
   seguranca, database)?
2. ★ Liste cada **tecnologia** que merece pasta em `skills/tecnologias/` (uma por stack).
3. Regras que devem ficar na **constituição** (sempre aplicam) vs. em skills condicionais?
4. **Anti-padrões** que a IA já repetiu no projeto e deve evitar.
5. Decisões de arquitetura que devem virar **ADR** no PRD inicial?
6. Nível de **rigor** da constituição (curta 1 página vs. detalhada 2–3 páginas)?
7. (Brownfield) Estratégia de adoção: gerar estrutura **sem tocar** `src/` — confirmado?
8. Prioridade de preenchimento: qual domínio gera mais retrabalho hoje?
9. Há **integrações** que merecem skill dedicada (pagamentos, mensageria, auth)?
10. Registrar hook via **git nativo**, husky/lefthook ou **Cursor hooks**?
11. O time usa **Cursor rules** legadas que devem migrar para `.agents/`?
12. Quem mantém o PRD e as skills após o setup (papel, ritual de revisão)?

**Gate:** lista de skills de tecnologia confirmada (pode ser vazia temporariamente com plano).

---

## Rodada 7 — Confirmação final ★

**Não execute `scaffold.sh` antes desta rodada.** Vale para greenfield e brownfield.

Apresente **resumo estruturado** em duas camadas quando brownfield:

- **Detectado (certeza alta):** lista com citação de arquivo/trecho.
- **Confirmado pelo usuário:** respostas das rodadas de incerteza.

Conteúdo do resumo:

1. Tipo de projeto (greenfield/brownfield)
2. Objetivo e escopo
3. Stack completa (versões)
4. **Dockerfile** (sim/não) e forma de deploy
5. Arquitetura e convenções
6. Segurança e restrições
7. **Testes unitários** (sim/não), runner e política
8. Comandos do hook
9. Skills a gerar (domínio + tecnologias)
10. Mecanismo de registro do hook
11. Itens ★ ainda **incertos** (deve ser vazio)

Perguntas obrigatórias:

1. ★ "O resumo está **correto**? Algo detectado automaticamente está **errado**?"
2. ★ "Posso **gerar a estrutura SDD** com base neste resumo?"
3. ★ "Existe arquivo existente que **não** devo sobrescrever?"
4. (Opcional) PRD e constituição **detalhados** ou **enxutos**?

Somente com confirmação explícita, prossiga para a Fase 2.

---

## Mapa de conteúdo por camada {#mapa-de-conteudo}

| Artefato | Responsabilidade | Conteúdo |
|----------|------------------|----------|
| `AGENTS.md` (raiz) | Garantir carregamento | Ponteiro curto para a constituição e as skills |
| `.spec/prd.md` | Produto e requisitos | Objetivo, escopo, personas, histórias, stack, restrições, RF (EARS), RNF, ADRs, questões em aberto |
| `.agents/rules/AGENTS.md` | Constituição da IA | Tom, escopo, gerenciador, restrições, padrões, ambiguidade |
| `.agents/hooks/*.sh` | Automação pré-commit | Lint, types; testes unitários **se** decisão = sim; `exit ≠ 0` bloqueia (após adaptado) |
| `.agents/skills/<dominio>/SKILL.md` | Domínio | Arquitetura, convenções, segurança, database |
| `.agents/skills/tecnologias/<stack>/SKILL.md` | Tecnologia | Idioms, anti-padrões, versões, libs aprovadas |

### Skills de domínio recomendadas (base)
- **arquitetura** — camadas, fronteiras, fluxo de dependência.
- **convencoes** — nomenclatura, estrutura de pastas, padrões de commit.
- **seguranca** — validação de entrada, autenticação, dados sensíveis, OWASP.
- **database** — modelagem, migrations, índices, prevenção de N+1.

### Onde colocar uma decisão: Regra vs. Skill
- **Sempre se aplica** → `.agents/rules/AGENTS.md`.
- **Depende do domínio/tecnologia da tarefa** → skill com `description` rica.

---

## Anti-padrões (não faça)

| Anti-padrão | Faça em vez disso |
|-------------|-------------------|
| "Detectei Next.js, sigo em frente" (incerto) | Pergunte só o que falta (App Router? deploy?) |
| "Detectei pnpm no lockfile" (certo) | Registre com citação; não pergunte de novo |
| "pnpm é padrão em TS" sem evidência | Classifique incerto e pergunte |
| "PRD genérico de SaaS" | Pergunte objetivo/escopo se incertos no repo |
| Greenfield: poucas perguntas | ≥8 por rodada no questionário completo |
| Brownfield: 50 perguntas redundantes | Pergunte **apenas** itens de certeza baixa |
| "Brownfield: assumi sem evidência" | Incerto → pergunta; certo → citação no resumo |
| "Pulei Rodada 7" | Sempre confirme o resumo antes do scaffold |
| "Assumi Dockerfile/testes pelo tipo de projeto" | Pergunte explicitamente — são decisões ★ sempre obrigatórias |

### Efeito das respostas nos artefatos

| Decisão | Se sim | Se não |
|---------|--------|--------|
| **Dockerfile** | PRD (stack/infra/deploy), ADR se relevante; skill `arquitetura` menciona container; registrar no resumo da Rodada 7. **Não** gere `Dockerfile` neste fluxo salvo pedido explícito do usuário. | PRD documenta deploy sem container; sem ADR de Docker. |
| **Testes unitários** | PRD (RNF/qualidade), constituição e skill `convencoes` exigem estrutura de testes; `pre-commit.sh` inclui passo de testes (comentado até `ENFORCE=true`). | Constituição: testes só mediante solicitação explícita; hook **sem** passo de testes; PRD registra a decisão. |
