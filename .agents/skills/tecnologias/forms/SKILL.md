---
name: forms
description: >-
  react-hook-form + zod no Guardadinho, incluindo o padrão de schema
  compartilhado entre form e Route Handler. Use ao criar ou alterar
  qualquer formulário (transações, regras recorrentes, fontes de renda,
  configuração tributária) ou seu schema de validação. Não use para a
  lógica de negócio validada pelo schema (ver skill projecao-financeira
  para regras de projeção/tributação).
---

# react-hook-form + zod

## Visão geral

Cada entidade tem **um único schema zod**, usado tanto no
`react-hook-form` (client, via `zodResolver`) quanto no Route Handler
(server) — a mesma fonte de verdade valida os dois lados.

## Regras (faça)

- Defina o schema em `lib/schemas/<entidade>.schema.ts` e derive o tipo do
  form com `z.infer`.

  ```ts
  // lib/schemas/recurring-rule.schema.ts
  export const RecurringRuleInputSchema = z.object({
    categoria_id: z.string().uuid(),
    nome: z.string().min(1),
    tipo_valor: z.enum(["fixo", "variavel"]),
    valor_fixo: z.number().positive().nullable(),
    dia_vencimento: z.number().int().min(1).max(31),
    frequencia: z.enum(["mensal", "anual"]),
    data_inicio: z.string().date(),
    data_fim: z.string().date().nullable(),
    ativo: z.boolean(),
  }).refine(
    (v) => v.tipo_valor !== "fixo" || v.valor_fixo !== null,
    { message: "valor_fixo é obrigatório quando tipo_valor é fixo", path: ["valor_fixo"] }
  );

  export type RecurringRuleInput = z.infer<typeof RecurringRuleInputSchema>;
  ```

- No form, use `zodResolver(RecurringRuleInputSchema)` — nunca escreva
  regras de validação duplicadas manualmente no componente.

  ```tsx
  const form = useForm<RecurringRuleInput>({
    resolver: zodResolver(RecurringRuleInputSchema),
  });
  ```

- No Route Handler, reuse o **mesmo** schema (`.safeParse`) antes de
  chamar a action — é a garantia de que o server nunca confia cegamente no
  client (ver skill `seguranca`).
- Modele condicionais de negócio (ex: `valor_fixo` obrigatório só quando
  `tipo_valor = fixo`) com `.refine()` no schema, não com `if` espalhado no
  componente ou na action.

## Anti-padrões (não faça)

- Não crie um schema de validação no client e outro (diferente) no server
  para a mesma entidade — um único schema em `lib/schemas/` é a fonte de
  verdade dos dois lados.
- Não valide manualmente com `if`/`else` em vez de zod — perde a garantia
  de que client e server validam exatamente a mesma regra.
- Não deixe mensagens de erro de campo em inglês ou com jargão zod cru —
  toda `message` de `.refine()`/`.min()`/etc. deve estar em português,
  pronta para exibir ao usuário.

## Referências

- PRD: `.spec/prd.md` → Modelo de dados, RNF02
- Skills relacionadas: `.agents/skills/seguranca/`,
  `.agents/skills/arquitetura/`
