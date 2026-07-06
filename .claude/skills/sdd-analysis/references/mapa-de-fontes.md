# Mapa de fontes — /sdd-analysis

Leia antes das Fases 1–4. Define **onde** buscar evidência conforme o tipo de consulta.

## Inventário base (toda análise)

Por raiz do projeto, verifique presença e relevância:

| Fonte | Path típico | O que extrair |
|-------|-------------|---------------|
| Entry genérico | `AGENTS.md` | Ponteiro para constituição; IDEs: Cursor, Codex, Copilot… |
| Entry Claude Code | `CLAUDE.md` | Índice skills, comandos, referência constituição |
| PRD | `.spec/prd.md` | Objetivo, stack, RF/RNF, restrições, ADRs, escopo |
| Specs | `.spec/specs/*.md` | Features, status, critérios de aceitação, dependências |
| Constituição | `.agents/rules/AGENTS.md` | Invariantes, índice de skills, regras globais |
| Skills (canônicas) | `.agents/skills/**/SKILL.md` | Regras condicionais por domínio/tecnologia |
| Bridge Claude Code | `.claude/rules/constitution.md` | Re-expõe constituição (deve referenciar .agents/) |
| Permissões | `.claude/settings.json` | Hooks e allow/deny Claude Code |
| Skills symlink | `.claude/skills` | Deve apontar para `../.agents/skills`; se não, é drift |
| Manifesto | `package.json`, `pyproject.toml`, etc. | Stack, scripts, versões |
| Código | `src/`, `app/`, `lib/`, `packages/` | Implementação real |
| Infra/qualidade | `Dockerfile`, configs lint/test | Restrições operacionais |
| Docs | `README`, `docs/` | Contexto de negócio e runbooks |
| Hook | `.agents/hooks/` | Automações locais (se existir) |

## Priorização por tipo de consulta

### Arquitetura / "como funciona"

1. Skill `arquitetura` + PRD (seção stack/escopo)
2. Estrutura de pastas + entrypoints (`main`, `app/layout`, routes)
3. Specs que descrevem o fluxo
4. Diagramas em `docs/` (se houver)

### Coerência PRD ↔ código ↔ skills

1. PRD (stack, restrições, RF)
2. Manifestos e configs
3. Skills `convencoes`, `seguranca`, `database`, `tecnologias/*`
4. Amostra representativa do código (não aleatória — siga a pergunta)
5. Matriz drift (similar à do sdd-enhance, mas **sem** plano de edição)

### Impacto de mudança ("se eu alterar X, o que quebra?")

1. Grep/semantic search por símbolo, rota, tipo ou tabela citada
2. Specs e PRD que referenciam o artefato
3. Testes existentes (somente leitura dos arquivos, sem executar)
4. Migrations/schema se envolver dados
5. MCP de banco para FKs/constraints (se aplicável)

### Viabilidade / estimativa (análise estática)

1. Specs relacionadas + status
2. Dependências entre specs (referências cruzadas)
3. Código já existente reutilizável
4. Skills de tecnologia aplicáveis
5. Lacunas no PRD ou specs incompletas

### Segurança / compliance (read-only)

1. Skill `seguranca` + PRD (RNF segurança)
2. Auth middleware, validação de entrada, secrets handling no código
3. Specs com requisitos de auth/LGPD
4. **Não** logar nem expor secrets encontrados — descreva apenas o padrão

### Integração externa

1. Spec da integração (se existir)
2. PRD (integrações listadas)
3. Código: clients, webhooks, env vars (nomes apenas, sem valores)
4. MCP context7/firecrawl para docs oficiais da API
5. MCP de banco para tabelas de sync/cache

### Diagnóstico de bug (análise estática)

1. Descrição do sintoma do usuário
2. Fluxo no código (call chain)
3. Spec/PRD com comportamento esperado
4. Git log read-only na área afetada
5. MCP browser **somente** se usuário pedir reprodução visual

## Profundidade de leitura

| Nível | Escopo | Quando |
|-------|--------|--------|
| Superficial | Scan + PRD + 1–2 arquivos-chave | Pergunta ampla de visão geral |
| Padrão | Scan + SDD completo + módulos citados | Maioria das consultas |
| Profunda | Padrão + specs relacionadas + MCPs + git history | Impacto, incidentes, decisões |

## Multi-projeto

- Um inventário e scan **por raiz**.
- Relatório único com seção por projeto ou comparativo, conforme a pergunta.
- Não fundir conclusões de projetos distintos sem evidência de integração.

## Proibido

- Editar qualquer fonte listada acima.
- Executar testes/builds/app para "provar" comportamento (salvo pedido explícito
  do usuário fora desta skill).
- Assumir comportamento não evidenciado em código, PRD ou spec.
