# Spec 025 — __TITLE__

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia. Ao preencher, substitua o título e remova todos os
> placeholders `<...>` e `__...__` restantes.
>
> **Não invente.** Onde faltar informação essencial, deixe um marcador explícito
> `[NECESSITA CLARIFICAÇÃO: pergunta objetiva]` em vez de assumir um valor plausível.
> Nenhum marcador deve sobreviver à conclusão da spec (ver checklist no fim).

| Campo | Valor |
|-------|-------|
| ID | 025 |
| Slug | `simulador-cenarios` |
| Status | Rascunho |
| Criada em | 2026-07-27 |
| Atualizada em | 2026-07-27 |
| Responsável | <owner> |

## Objetivo

<O que esta feature resolve e para quem. Uma a três frases. Relacione ao PRD. Foque no
valor para o usuário — não na solução técnica.>

## Contexto

<Por que agora, qual problema/oportunidade, o que já existe no projeto que se conecta.>

## Escopo

**Dentro do escopo**
- <incluído nesta feature>

**Fora do escopo**
- <explicitamente NÃO incluído — é aqui que mora o controle de escopo>

## Histórias de usuário

> Formato: Como `<papel>`, quero `<capacidade>`, para `<benefício>`.

- **HU01** — Como `<papel>`, quero `<capacidade>`, para `<benefício>`.
- **HU02** — <...>

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| <ex.: Usuário autenticado> | <o que faz> |

## Requisitos Funcionais (EARS)

> Escreva cada requisito como **comportamento observável e testável**, usando um dos
> cinco padrões EARS (ver `references/diretrizes-de-spec.md`). Cada RF deve rastrear-se
> a uma história de usuário.

- **RF01** (HU01) — O sistema DEVE <comportamento sempre verdadeiro>. _(ubíquo)_
- **RF02** (HU01) — QUANDO <gatilho>, o sistema DEVE <resposta>. _(evento)_
- **RF03** (HU02) — ENQUANTO <estado>, o sistema DEVE <comportamento>. _(estado)_
- **RF04** (HU02) — SE <condição de erro>, ENTÃO o sistema DEVE <resposta>. _(indesejado)_
- **RF05** — ONDE <recurso opcional habilitado>, o sistema DEVE <comportamento>. _(opcional)_

## Requisitos Não-Funcionais

> Mensuráveis. Evite termos vagos ("rápido", "seguro") — use números e padrões.

- **RNF01** — <ex.: P95 < 300ms no endpoint X sob 100 req/s>.
- **RNF02** — <segurança, rate limiting, disponibilidade, observabilidade>.

## Design técnico

<Abordagem proposta: fluxo, componentes, camadas envolvidas, sequência. Alinhe aos
padrões das skills de `.agents/skills/`. Mantenha em nível de arquitetura — sem código
de produção.>

### Contratos (API / dados)

<Endpoints, payloads, eventos ou modelo de dados afetado. Use exemplos concretos.>

### Integrações externas

<Serviços de terceiros, escopos de permissão/OAuth, credenciais, ambientes
(sandbox/produção), limites de uso.>

## Dependências

- <Specs, serviços, libs ou features das quais esta depende.>

## Decisões técnicas (ADRs)

> Cada ADR registra **contexto, decisão, motivo e alternativas descartadas**, e referencia
> o(s) RF que a originou. O motivo é o que permite revisitar a decisão no futuro.

### ADR-001 — <título da decisão> (atende: RF0x)
- **Contexto:** <problema que motivou>
- **Decisão:** <o que foi decidido>
- **Motivo:** <por que; alternativas descartadas>
- **Consequências:** <trade-offs aceitos>

## Riscos e trade-offs

- <Risco> → <mitigação>

## Critérios de aceitação

> Condições **verificáveis** que definem "pronto". Prefira o formato EARS para que cada
> critério seja testável sem ambiguidade. Cada critério deve mapear a um RF.

- [ ] (RF01) O sistema DEVE <condição verificável>.
- [ ] (RF02) QUANDO <gatilho>, o sistema DEVE <resultado observável>.
- [ ] (RF04) SE <condição de erro>, ENTÃO o sistema DEVE <resposta esperada>.

## Plano de implementação

> Tarefas de alto nível, não a implementação final. Cada tarefa deve ser pequena,
> independente e verificável.

1. <Passo 1>
2. <Passo 2>

## Skills relacionadas

- `.agents/skills/<dominio>/` — <por que se aplica>
- `.agents/skills/tecnologias/<stack>/` — <por que se aplica>

## Checklist de autorrevisão da spec

> "Testes unitários" da spec. Marque tudo antes de mudar o Status para além de
> `Rascunho`. Se algum item falhar, refine a spec ou registre `[NECESSITA CLARIFICAÇÃO]`.

- [ ] Nenhum marcador `[NECESSITA CLARIFICAÇÃO]` pendente.
- [ ] Todo RF é observável, testável e usa um padrão EARS.
- [ ] Todo RF rastreia a uma história de usuário; todo critério rastreia a um RF.
- [ ] "Fora do escopo" está preenchido.
- [ ] RNF são mensuráveis (sem termos vagos).
- [ ] Critérios de aceitação são verificáveis.
- [ ] Toda ADR tem motivo e alternativas descartadas.
- [ ] A spec não contém código de produção (descreve o quê/porquê, não o como).
- [ ] Sem complexidade não justificada (sem "pode vir a precisar").
