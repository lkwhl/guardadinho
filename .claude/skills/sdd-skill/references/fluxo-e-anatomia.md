# Fluxo de detecção, questionário e anatomia da skill

Apoio para as Fases 2, 3, 5 e 6 do `SKILL.md`. Regra única: **opere sempre sobre as
skills do projeto aberto (`.agents/skills/`), nunca sobre as skills globais
(`~/.cursor/skills/`); e não invente — pergunte o que não puder detectar.**

## Contents

- Detecção: nova vs. existente (Fase 2)
- Domínio vs. tecnologia (Fase 2/4)
- Banco de perguntas de clarificação (Fase 3)
- Registro na constituição (Fase 5)
- Anatomia de uma boa skill (Fase 4)
- Checklist de qualidade (Fase 6)

## Detecção: nova vs. existente (Fase 2)

1. Liste as skills do projeto: `.agents/skills/**/SKILL.md` (inclui `tecnologias/`).
2. Leia o `name` e a `description` de cada uma.
3. Case a solicitação do usuário contra elas por **assunto/gatilho**, não por nome literal
   (ex.: pedido sobre "cache Redis" casa com uma skill `tecnologias/redis` ou `database`).
4. Apresente o resultado e **confirme com o usuário** antes de agir:
   - **Candidata encontrada** → mencione a skill (caminho + uma linha da `description`) e
     pergunte se deve **melhorá-la** ou **criar uma nova**.
   - **Nenhuma candidata** → confirme a intenção de **criar nova** e pergunte se é skill de
     **domínio** ou de **tecnologia**.

Nunca decida sozinho entre editar e criar quando houver ambiguidade.

## Domínio vs. tecnologia (Fase 2/4)

- **Domínio** → `.agents/skills/<nome>/SKILL.md` — assunto transversal (ex.: `arquitetura`,
  `seguranca`, `observabilidade`, `convencoes`).
- **Tecnologia** → `.agents/skills/tecnologias/<nome>/SKILL.md` — idioms e anti-padrões de
  uma stack específica (ex.: `laravel`, `react`, `redis`).

O script aceita `--tech` para o caso de tecnologia.

## Banco de perguntas de clarificação (Fase 3)

Gere de 3 a 6 perguntas **direcionadas** à solicitação e ao contexto do projeto (não
faça todas; escolha as que removem ambiguidade real). Prefira múltipla escolha.

- **Escopo:** qual assunto único esta skill cobre? O que fica **fora** dela?
- **Gatilhos:** em quais situações o agente deve aplicá-la automaticamente?
- **Regras (faça):** quais padrões concretos do projeto ela deve impor? Há exemplo de
  código real?
- **Anti-padrões (não faça):** quais erros recorrentes o time quer eliminar?
- **Tecnologia:** versão/lib/framework e convenções específicas (se aplicável).
- **Relações:** depende de ou complementa outra skill? Qual seção do PRD a embasa?
- **Para edição:** o que está faltando ou desatualizado na skill atual? Mudou o escopo
  (e, portanto, os gatilhos da `description`)?

## Registro na constituição (Fase 5)

Após criar/editar a skill, **registre-a na constituição** do projeto para discoverability,
de forma idempotente:

1. Abra `.agents/rules/AGENTS.md`.
2. Garanta uma seção de índice de skills (crie ao final se não existir):

   ```markdown
   ## Skills do projeto

   Skills disponíveis em `.agents/skills/` (carregadas conforme a `description`):

   - `.agents/skills/<nome>/` — <uma linha sobre quando se aplica>
   ```

3. Adicione **uma entrada** para a skill (caminho + uma linha). Se já existir, atualize a
   linha em vez de duplicar. Não toque em outras seções da constituição.

## Anatomia de uma boa skill (Fase 4)

Frontmatter com dois campos obrigatórios:

- `name` — kebab-case, minúsculas/números/hífens, máx. 64 caracteres, único.
- `description` — terceira pessoa, com **o quê + quando** e palavras-gatilho; inclua um
  gatilho negativo ("Não use para ...") se houver risco de ativação indevida. Sem `<`/`>`.

Corpo em forma imperativa, explicando o **porquê**, com **escopo estreito** e exemplos de
código. Estrutura: Visão geral → Regras (faça) → Anti-padrões (não faça) → Referências.

Ajuste os **graus de liberdade** à fragilidade: alta liberdade (texto) quando há várias
abordagens válidas; baixa liberdade (passos/scripts exatos) quando a consistência é
crítica. Mantenha **terminologia consistente** e **referências um nível** de profundidade.

## Checklist de qualidade (Fase 6)

- [ ] `description` específica, em terceira pessoa, com o quê + quando + gatilhos.
- [ ] Escopo estreito — a skill cobre um único assunto.
- [ ] Regras acionáveis com exemplo de código; anti-padrões com o motivo.
- [ ] Sem informação datada; terminologia consistente.
- [ ] Corpo < 500 linhas; detalhe extenso movido para referência (um nível).
- [ ] Sem complexidade não justificada (sem "pode vir a precisar").
- [ ] Skill registrada na constituição (`.agents/rules/AGENTS.md`).
- [ ] (Edição) escopo e gatilhos da `description` revisados se o escopo mudou.
