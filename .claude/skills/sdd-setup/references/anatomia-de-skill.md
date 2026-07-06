# Anatomia de uma boa skill de projeto

Apoio para a Fase 5 do `SKILL.md`. Use ao gerar as skills de domínio
(`.agents/skills/<dominio>/SKILL.md`) e de tecnologia
(`.agents/skills/tecnologias/<stack>/SKILL.md`). Os critérios derivam das boas
práticas oficiais de autoria de Agent Skills.

## Frontmatter

Toda skill começa com frontmatter YAML de dois campos obrigatórios:

```yaml
---
name: nome-em-kebab-case
description: >-
  O que a skill faz e QUANDO aplicá-la, com palavras-gatilho explícitas. Ex.:
  "Padrões de camada de serviço e repositório para esta API. Use ao criar ou
  alterar services, repositories, casos de uso ou regras de negócio."
---
```

- `name` — minúsculas, números e hífens; máximo 64 caracteres; único.
- `description` — terceira pessoa, inclui **o quê + quando**, lista palavras-gatilho e,
  se houver risco de ativação indevida, um gatilho negativo ("Não use para ..."). Sem
  os caracteres `<` ou `>` no frontmatter.

> A `description` é o mecanismo de descoberta da skill. É nela que vai todo o "quando
> usar" — não no corpo.

## Corpo (instruções)

Escreva em **forma imperativa** e **explique o porquê**, não apenas o quê — o modelo
generaliza melhor quando entende a razão. Use terminologia consistente. Estrutura
recomendada:

```markdown
# Nome da Skill

## Visão geral
Uma frase sobre o propósito desta skill no projeto.

## Regras (faça)
- Regra acionável, com exemplo concreto e o motivo.

  ```<linguagem>
  // exemplo correto
  ```

## Anti-padrões (não faça)
- O que o time quer eliminar — e por quê.

  ```<linguagem>
  // exemplo do erro a evitar
  ```

## Referências
- PRD: `.spec/prd.md` (seção relevante)
- Skills relacionadas: `.agents/skills/<outra>/`
```

## Graus de liberdade

Ajuste a especificidade à fragilidade da tarefa (princípio oficial da Anthropic):

- **Alta liberdade** (instruções em texto) — quando há várias abordagens válidas e a
  decisão depende do contexto. Dê direção geral e confie no modelo.
- **Média liberdade** (pseudocódigo / scripts parametrizados) — quando existe um padrão
  preferido com alguma variação aceitável.
- **Baixa liberdade** (script específico, sem parâmetros) — quando a operação é frágil,
  a consistência é crítica e a sequência é exata. Ex.: "Rode exatamente este comando."

Analogia: ponte estreita sobre o abismo → instruções exatas (baixa liberdade); campo
aberto sem perigo → direção geral (alta liberdade).

## Feedback loops

Para tarefas sensíveis à qualidade, instrua o ciclo **validar → corrigir → repetir**.
O "validador" pode ser um script ou um checklist de referência. Só avance quando tudo
passar. Esse padrão eleva muito a qualidade do resultado.

## Critérios de qualidade

- **Escopo estreito** — uma skill resolve um assunto, não "tudo".
- **Acionável** — regras concretas com exemplo de código, não filosofia.
- **Auto-descoberta** — `description` específica, com gatilhos reais.
- **Atual e versionada** — evolui no Git junto com o código.
- **Concisa** — < 500 linhas; mova detalhe extenso para um arquivo de referência.
- **Referências um nível de profundidade** — todos os arquivos de apoio ligam-se direto
  do `SKILL.md`. Evite referência aninhada (A → B → C): o modelo pode ler só parte dos
  arquivos profundos.
- **TOC em arquivos longos** — arquivos de referência com mais de 100 linhas começam com
  um índice (`## Contents`), para que o escopo seja visível mesmo em leitura parcial.

## Anti-padrões ao escrever skills

- Vaga ("siga boas práticas") — não orienta nada.
- Grande demais — vira documentação inerte.
- Sem exemplos — instrução abstrata é difícil de seguir.
- Excesso de MUST/NUNCA — torna a skill frágil; prefira explicar o motivo.
- Terminologia inconsistente (misturar "endpoint", "rota", "URL" para a mesma coisa).
- Informação datada ("antes de agosto/2025 use...") — prefira uma seção "Padrões antigos"
  separada do conteúdo atual.
- Oferecer opções demais — dê um padrão com uma saída de escape, não cinco alternativas.
- Caminhos no estilo Windows (`scripts\x.py`) — use sempre barras normais (`scripts/x.py`).
