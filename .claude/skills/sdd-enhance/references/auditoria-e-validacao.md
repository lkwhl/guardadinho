# Auditoria, confirmação e validação (Fases 4–5 e 8)

## Fase 4 — Perguntas (só incerteza)

**Não** repita o que a matriz marcou como **Confirmado**. Pergunte quando:

- Drift pode ser intencional (legado, migração em andamento).
- Remoção ou renumeração de RF/HU/ADR no PRD.
- Criar/remover skill de tecnologia.
- Objetivo de produto no README contradiz o PRD.
- Múltiplas stacks válidas (monorepo) e escopo da atualização é ambíguo.

Use `AskQuestion` quando houver alternativas finitas.

### Perguntas sempre úteis antes de editar

1. ★ Confirma **atualizar** PRD e skills com base na auditoria?
2. ★ Há seções do PRD ou skills que **não** devem ser alteradas?
3. ★ Escopo: só projeto aberto ou também paths adicionais? (listar)
4. (Se drift legado) Documentar como **anti-padrão** ou alinhar PRD ao código novo?

## Fase 5 — Resumo pré-edição (obrigatório)

Apresente antes de gravar arquivos:

```markdown
## Resumo /sdd-enhance

### Projetos auditados
- `<path>` — drift: N itens

### Alterações planejadas
| Arquivo | Tipo | Resumo da mudança |
|---------|------|-------------------|
| .spec/prd.md | Atualizar | Stack, RF04, RNF02 |
| .agents/skills/tecnologias/next/SKILL.md | Enriquecer | App Router, pnpm |

### Sem alteração
- `.spec/specs/*` (fora do escopo)
- Código fonte

### Pendências / incertezas
- (vazio ou lista)
```

Obtenha confirmação explícita. **Não edite** sem ela.

## Fase 8 — Checklist de autorrevisão

Percorra após gravar:

### PRD
- [ ] Stack sincronizada com manifesto(s).
- [ ] Nenhum placeholder `<...>` literal.
- [ ] RF/RNF em EARS; sem implementação detalhada.
- [ ] ADRs existentes preservadas.
- [ ] Marcadores `[NECESSITA CLARIFICAÇÃO]` só para lacunas reais.

### Skills
- [ ] Cada skill com `name` + `description` válidos.
- [ ] Exemplos citam padrões **reais** do repo.
- [ ] Anti-padrões refletem dívida legada acordada.
- [ ] Skills novas registradas na constituição.
- [ ] Nenhuma skill global alterada.

### Coerência cruzada
- [ ] PRD stack = skill `tecnologias/<stack>`.
- [ ] Constituição gerenciador = manifesto.
- [ ] `arquitetura` descreve pastas que existem no scan.
- [ ] Sem contradição entre skills do mesmo domínio.

### Rastreabilidade
- [ ] Matriz de auditoria arquivada no resumo final da sessão.
- [ ] Usuário informado de arquivos tocados.

## Anti-padrões

| Anti-padrão | Correto |
|-------------|---------|
| Atualizar PRD sem scan | Rodar `scan-project.sh` + leitura dirigida |
| Reescrever PRD inteiro | Edição cirúrgica por seção com drift |
| Skill genérica pós-auditoria | Exemplos e paths do projeto auditado |
| Editar specs sem pedido | Escopo = PRD + skills + constituição |
| Assumir monorepo = um PRD | Um PRD por raiz SDD |
| Pular confirmação | Fase 5 obrigatória |
