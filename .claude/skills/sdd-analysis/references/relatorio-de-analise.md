# Template do relatório — /sdd-analysis

Use este formato na **Fase 7**. Adapte seções vazias — não preencha com suposições.

## Estrutura obrigatória

```markdown
# Análise: [título curto da consulta]

## Resposta direta

[1–3 parágrafos assertivos respondendo à pergunta central. Conclusão primeiro.]

## Escopo analisado

- **Raiz(es):** ...
- **Profundidade:** superficial | padrão | profunda
- **Fontes consultadas:** PRD, specs (lista), skills (lista), código (módulos), docs, MCPs (quais)
- **Fora do escopo:** o que não foi analisado e por quê

## Evidências

### Documentação (PRD / specs / skills)

| Afirmação | Fonte | Trecho / referência |
|-----------|-------|---------------------|
| ... | `.spec/prd.md` | ... |

### Código e configs

| Afirmação | Fonte | Trecho / referência |
|-----------|-------|---------------------|
| ... | `src/...` | ... |

### Dados externos (MCP)

| Afirmação | MCP / ferramenta | Observação |
|-----------|------------------|------------|
| ... | postgres-... | ... |

(Omita subseções sem conteúdo.)

## Coerência e conflitos

| Área | Documentado | Implementado | Veredito |
|------|-------------|--------------|----------|
| ... | ... | ... | alinhado | drift | legado | indeterminado |

## Riscos e trade-offs

- [Opcional] Riscos identificados com base nas evidências.

## Lacunas e incertezas

- O que não foi possível verificar.
- Dados que faltaram (MCP indisponível, spec ausente, código ofuscado, etc.).

## Próximo passo sugerido

[Um encaminhamento claro — ou "Nenhuma ação SDD necessária; consulta respondida."]

Exemplos:
- Para especificar a feature antes de implementar: `/sdd-spec [descrição]`
- Para reconciliar PRD/skills com o código: `/sdd-enhance`
- Para implementar spec existente: `/sdd-exec [ref-da-spec]`
```

## Qualidade do relatório

- **Assertivo:** evite "talvez" sem qualificador de evidência; use "não há evidência de…".
- **Rastreável:** toda conclusão material deve ter linha na tabela de evidências ou citação inline.
- **Completo:** se a pergunta tiver subperguntas, responda cada uma explicitamente.
- **Conciso:** detalhes extensos vão nas tabelas; a resposta direta permanece legível.

## Matriz de confiança (uso interno → refletir no texto)

| Confiança | Critério |
|-----------|----------|
| Alta | Múltiplas fontes concordantes ou código unívoco |
| Média | Uma fonte forte ou inferência com ressalvas declaradas |
| Baixa | Sinal parcial, conflito não resolvido ou MCP falhou |

Declare confiança **baixa** quando houver lacuna — não eleve para alta por intuição.

## Anti-padrões

- Relatório só com opinião, sem citações.
- Listar arquivos lidos sem conectar à pergunta.
- Sugerir implementação inline (fora do escopo — use `/sdd-spec` ou `/sdd-exec`).
- Editar arquivos "para corrigir drift encontrado" (use `/sdd-enhance`).
