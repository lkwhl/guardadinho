# Atualização do PRD (Fase 6)

Apoio para reconciliar `.spec/prd.md` com o estado real do projeto.

## Princípio

**O PRD reflete o produto e as restrições como estão hoje** — não como estavam quando
foi escrito. Atualize com evidência do código e das configs; não invente produto novo.

## Seções do PRD (ordem do template)

| Seção | Fonte de verdade na auditoria | Regra de atualização |
|-------|------------------------------|----------------------|
| Objetivo / Problema | README, docs, conversa prévia | Só altere se drift claro ou usuário confirmar |
| Escopo | Código + specs existentes | Dentro/fora alinhado ao que o repo realmente faz |
| Personas / Atores | Rotas, papéis, módulos admin | Derive de auth/RBAC detectado |
| Histórias (alto nível) | Módulos/features visíveis | Ajuste ou adicione HU; não duplique specs |
| Stack técnica | Manifestos, lockfiles, Dockerfile | **Sempre** sincronizar com detecção |
| Restrições | RNF no código, env, constituição | Performance/segurança/compliance mensuráveis |
| RF (EARS) | Comportamentos estáveis do produto | Ubíquos do que o sistema **já** faz |
| RNF | Latência, escala, observabilidade | Números ou referência explícita |
| ADRs inline | Decisões no código + specs executadas | Adicione ADR de reconciliação se necessário |
| Questões em aberto | Lacunas da auditoria | Remova resolvidas; adicione novas incertezas |

## O que preservar

- ADRs propagadas por `sdd-exec` — **não remova**; complemente se o código evoluiu.
- IDs de RF/RNF/HU existentes — **renumerar só** se usuário autorizar refatoração do PRD.
- Tom e estrutura do documento — edite conteúdo, não reescreva do zero sem necessidade.

## Formato EARS (RF)

Mantenha notação EARS em pt-BR (ubíquo, evento, estado, indesejado, opcional). Exemplo
de atualização por drift:

```markdown
- **RF04** — O sistema DEVE usar pnpm como gerenciador de pacotes em projetos TypeScript. _(ubíquo — reconciliado com package.json)_
```

## Registro de reconciliação

Ao final do PRD (ou em Questões em aberto), opcionalmente adicione uma linha de
rastreio:

```markdown
- **Reconciliação:** PRD atualizado por `/sdd-enhance` em <data> — ver matriz de auditoria.
```

## Marcadores

- Remova `[NECESSITA CLARIFICAÇÃO]` quando a auditoria resolveu o ponto.
- Adicione marcador **somente** para lacunas **incertas** pós-Fase 5.

## Não fazer

- Criar specs de feature dentro do PRD.
- Apagar escopo que ainda existe no código sem confirmar deprecação.
- Incluir implementação (nomes de classes, algoritmos) nos RF.
