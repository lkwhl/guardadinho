# PRD — <NOME DO PROJETO>

> Primeira spec do projeto: a fonte de verdade sobre produto e requisitos.
> Específico o suficiente para a IA não inferir nada crítico; conciso o suficiente
> para o time manter atualizado sem atrito. Versionado em `.spec/prd.md`.
> Ao preencher, remova todos os placeholders `<...>`.
>
> **Não invente.** Onde faltar informação essencial, registre
> `[NECESSITA CLARIFICAÇÃO: pergunta objetiva]` em vez de assumir um valor.

## Objetivo / Problema

<Qual problema/dor o produto resolve, para quem e por quê. Uma a três frases. Comece
pelo problema, não pela solução.>

## Escopo

**Dentro do escopo**
- <funcionalidade incluída>

**Fora do escopo**
- <o que explicitamente NÃO será feito nesta fase>

## Personas / Atores

| Persona | Papel | Necessidade principal |
|---------|-------|-----------------------|
| <ex.: Admin> | <gerencia o sistema> | <o que precisa fazer> |

## Histórias de usuário (alto nível)

> Formato: Como `<persona>`, quero `<capacidade>`, para `<benefício>`.
> Detalhamento e critérios ficam nas specs de feature (`.spec/specs/`).

- **HU01** — Como `<persona>`, quero `<capacidade>`, para `<benefício>`.
- **HU02** — <...>

## Stack técnica

- **Linguagem(ns):** <ex.: TypeScript 5.x>
- **Framework(s):** <ex.: Next.js 15, NestJS>
- **Gerenciador de pacotes:** <ex.: pnpm — proibido npm/yarn>
- **Banco de dados:** <ex.: PostgreSQL 16>
- **Infra / deploy:** <ex.: Docker, AWS ECS>

## Restrições

- **Performance:** <ex.: P95 < 300ms em endpoints críticos>
- **Segurança:** <ex.: OWASP Top 10; dados sensíveis nunca logados>
- **Compliance:** <ex.: LGPD>
- **Outras:** <limites técnicos, orçamento, prazos inegociáveis>

## Requisitos Funcionais (EARS)

> Comportamentos observáveis do produto, em notação EARS (ubíquo, evento, estado,
> indesejado, opcional). Detalhe por feature vive nas specs.

- **RF01** — O sistema DEVE <comportamento sempre verdadeiro>. _(ubíquo)_
- **RF02** — QUANDO <gatilho>, o sistema DEVE <resposta>. _(evento)_
- **RF03** — SE <condição de erro>, ENTÃO o sistema DEVE <resposta>. _(indesejado)_

## Requisitos Não-Funcionais

> Mensuráveis. Evite termos vagos — use números e padrões.

- **RNF01** — <performance, escala, disponibilidade — com alvo numérico>
- **RNF02** — <segurança, observabilidade, limites>

## Decisões técnicas (ADRs inline)

> A skill `sdd-exec` propaga aqui as ADRs aplicadas durante a implementação das specs.

### ADR-001 — <título da decisão>
- **Contexto:** <problema que motivou a decisão>
- **Decisão:** <o que foi decidido>
- **Motivo:** <por que, e alternativas descartadas>
- **Consequências:** <trade-offs aceitos>

## Questões em aberto e riscos

> Incertezas a resolver e riscos a acompanhar. Atualize conforme o produto evolui.

- **Questão:** <pergunta sem resposta> → `[NECESSITA CLARIFICAÇÃO: ...]`
- **Risco:** <risco> → <mitigação>
