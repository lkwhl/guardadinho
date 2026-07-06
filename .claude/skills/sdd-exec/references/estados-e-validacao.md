# Estados da spec e validação da execução

Apoio para as Fases 3 a 6 do `SKILL.md`. Define o ciclo de status e como validar a
implementação antes de marcar a spec.

## Ciclo de status

```
Rascunho ──▶ Em andamento ──▶ Concluída
                  │
                  └──────────▶ Bloqueada   (impedida: dependência/ambiguidade/falha)
```

| Status | Significado | Quando aplicar |
|--------|-------------|----------------|
| `Rascunho` | Spec escrita, execução não iniciada | Estado inicial (criado pela skill sdd-spec) |
| `Em andamento` | Implementação em curso | No início da Fase 4 |
| `Concluída` | Todos os critérios de aceitação atendidos | No fim da Fase 5, se tudo passou |
| `Bloqueada` | Impedimento não resolvido | Dependência ausente, ambiguidade ou falha sem solução |

O script `set-status.sh` aceita apenas esses quatro valores e atualiza também o campo
"Atualizada em" (quando presente na spec). Não edite o status manualmente.

## Pré-requisitos antes de implementar (Fase 3)

- **Status atual `Concluída`** → confirme com o usuário antes de reexecutar.
- **Status atual `Bloqueada`** → confirme que o impedimento foi resolvido.
- **Dependências** declaradas na spec não prontas → marque `Bloqueada` e pare.
- **Informação crítica ausente** (credenciais, decisão de design, ambiente) → pergunte;
  não preencha por suposição.

## Validação dos critérios de aceitação (Fase 5)

Aplique o ciclo **validar → corrigir → repetir** (feedback loop): só conclua quando
todos os critérios passarem.

1. Percorra **cada** critério de aceitação da spec. Como estão em EARS, cada um colapsa
   em uma afirmação testável (gatilho → resposta esperada).
2. Confirme o atendimento por **inspeção do código** implementado.
3. Verifique a **rastreabilidade**: cada RF tem código correspondente; cada critério
   mapeia a um RF atendido. Aponte requisitos sem cobertura.
4. Aplique o **gate de simplicidade**: nenhuma complexidade (camada, abstração,
   dependência) foi introduzida sem um requisito que a justifique.
5. Se algum critério falhar, corrija e revalide o item. Se não puder ser atendido,
   registre o motivo e trate como bloqueio.
6. Execute lint/build/testes **somente** se a spec exigir explicitamente ou o usuário
   autorizar — caso contrário, não rode a aplicação/builds/testes.

## Definição do status final (Fase 6)

- Todos os critérios atendidos → `Concluída`.
- Impedimento remanescente → `Bloqueada`, com o motivo registrado no resumo.
