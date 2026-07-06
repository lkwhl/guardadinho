# Diretrizes para escrever uma spec de feature

Apoio para as Fases 3 e 5 do `SKILL.md`. **Antes de perguntar ao usuário**, leia
[questionario-de-clarificacao.md](questionario-de-clarificacao.md) (Fase 3). Ao
preencher o conteúdo de uma spec gerada em `.spec/specs/` (Fase 5), use este arquivo.
Objetivo: specs que a IA implemente sem inferir nada crítico e que o time consiga manter.

## Contents

- Princípio central
- O quê/porquê vs. como
- Marcadores de clarificação
- Notação EARS (requisitos e critérios)
- Seção a seção
- Histórias de usuário e requisitos funcionais
- Rastreabilidade
- ADRs
- Gate de simplicidade
- Checklist de autorrevisão
- Relação com as skills
- Ciclo de status

## Princípio central

**Específico o suficiente** para guiar a implementação; **conciso o suficiente** para
manter. A spec descreve o **o quê** e o **porquê** — não a implementação final. O
"como detalhado" emerge no código; aqui ficam apenas tarefas de alto nível.

## O quê/porquê vs. como

Mantenha a abstração correta. A spec captura comportamento e restrições; o código
captura a implementação. Isso mantém a spec estável mesmo quando a tecnologia muda.

- Bom (o quê): "O sistema DEVE persistir o token de atualização do usuário."
- Ruim (como): "Criar `GoogleOAuthService` com método `getToken()` usando axios."

Não coloque stack, nomes de classes, algoritmos ou código de produção nos requisitos.
Essas decisões vivem no Design técnico (em nível de arquitetura) e nas ADRs.

## Marcadores de clarificação

**Nunca preencha por suposição.** Requisitos essenciais (★) devem ser resolvidos nas
**sete rodadas da Fase 3** — não use marcadores para adiar o que o questionário já cobre.
Quando, após a Rodada 7, ainda faltar um ponto **não essencial**, insira um marcador
explícito no local exato:

```
[NECESSITA CLARIFICAÇÃO: o login usa e-mail/senha, SSO ou OAuth?]
```

Isso evita o erro comum de a IA assumir um padrão plausível mas incorreto. Todos os
marcadores devem ser resolvidos (perguntando ao usuário) antes de a spec sair de
`Rascunho`. A presença de qualquer marcador reprova o checklist de autorrevisão.

## Notação EARS (requisitos e critérios)

EARS (Easy Approach to Requirements Syntax) reduz cada requisito a uma afirmação única
e testável. Use os cinco padrões, em pt-BR:

| Padrão | Forma | Exemplo |
|--------|-------|---------|
| Ubíquo | "O sistema DEVE `<comportamento>`." | O sistema DEVE registrar toda tentativa de autenticação. |
| Evento | "QUANDO `<gatilho>`, o sistema DEVE `<resposta>`." | QUANDO o usuário envia o formulário de login, o sistema DEVE validar as credenciais no provedor. |
| Estado | "ENQUANTO `<estado>`, o sistema DEVE `<comportamento>`." | ENQUANTO uma sincronização ocorre, o sistema DEVE exibir um indicador de progresso. |
| Indesejado | "SE `<condição>`, ENTÃO o sistema DEVE `<resposta>`." | SE a validação falhar 3 vezes em 60s, ENTÃO o sistema DEVE bloquear a conta por 15 min. |
| Opcional | "ONDE `<recurso habilitado>`, o sistema DEVE `<comportamento>`." | ONDE o MFA está habilitado, o sistema DEVE exigir um código TOTP após a senha. |

Cada padrão colapsa em uma afirmação verificável: sem ambiguidade sobre gatilho, escopo
ou resposta. A IA consegue gerar o código e o teste a partir do requisito, sem chutar.

## Seção a seção

| Seção | O que entra | Erro comum a evitar |
|-------|-------------|---------------------|
| Objetivo | Valor para o usuário, ligado ao PRD | Descrever solução técnica em vez do problema |
| Contexto | Por que agora; o que já existe | Repetir o objetivo |
| Escopo | Limites claros (dentro/fora) | Deixar o "fora" vazio — é onde mora o controle de escopo |
| Histórias de usuário | Como/quero/para | Pular o "para" (o benefício) |
| RF | Comportamentos observáveis em EARS | Descrever implementação ("usa Redis") em vez de comportamento |
| RNF | Performance, segurança, rate limiting | Números vagos ("rápido") |
| Design técnico | Fluxo, camadas, sequência | Colar código de produção |
| Contratos | Endpoints, payloads, modelo de dados | Contrato ambíguo, sem exemplo |
| Integrações | Escopos OAuth, ambientes, limites | Omitir sandbox vs produção |
| ADRs | Decisão + motivo + alternativas + RF de origem | Registrar só a decisão, sem o porquê |
| Critérios de aceitação | Condições verificáveis (EARS) | Critérios não testáveis |

## Histórias de usuário e requisitos funcionais

Escreva histórias no formato `Como <papel>, quero <capacidade>, para <benefício>` e
derive os RF delas. O RF é o comportamento observável; não a tarefa de implementação.

- Bom: "RF02 (HU01) — QUANDO o usuário retorna do consentimento OAuth, o sistema DEVE
  persistir o token de atualização."
- Ruim: "RF02 — Criar `GoogleOAuthService` com método `getToken()`."

## Rastreabilidade

Mantenha a cadeia: **História de usuário → RF → Critério de aceitação → ADR**. Anote o
identificador de origem entre parênteses (ex.: `RF02 (HU01)`, critério `(RF02)`,
`ADR-001 (atende: RF02)`). Rastreabilidade permite verificar cobertura e impacto de
mudanças sem reabrir toda a discussão.

## ADRs

Toda decisão técnica relevante registra **contexto, decisão, motivo e alternativas
descartadas**, e referencia o RF que a originou. O motivo é o que permite revisitar a
decisão no futuro sem reabrir toda a discussão. (A skill `sdd-exec` propaga as ADRs
aplicadas para o `prd.md` ao concluir a implementação.)

## Gate de simplicidade

Antes de finalizar, combata o over-engineering: toda complexidade (camada extra,
abstração, dependência nova, projeto adicional) precisa de justificativa explícita
ligada a um requisito. Sem requisito que a sustente, remova. Não inclua recursos
especulativos ("pode vir a precisar").

## Checklist de autorrevisão

A spec traz, ao final, um checklist que funciona como "teste unitário" do documento.
Percorra-o antes de tirar a spec de `Rascunho`; itens reprovados viram refino ou
marcador `[NECESSITA CLARIFICAÇÃO]`.

## Relação com as skills

Em "Skills relacionadas", aponte as `.agents/skills/` que regem a implementação (ex.:
`seguranca`, `tecnologias/<stack>`). A execução (skill `sdd-exec`) seguirá esses
padrões — alinhar aqui evita retrabalho depois.

## Ciclo de status

A spec nasce em `Rascunho`. A skill `sdd-exec` movimenta o `Status` durante a
implementação (`Em andamento` → `Concluída` ou `Bloqueada`). Não edite o `Status`
manualmente neste fluxo.
