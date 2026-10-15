import { z } from "zod";

export const RecurringRuleInputSchema = z
  .object({
    categoria_id: z.string().min(1, "Selecione a categoria"),
    nome: z.string().trim().min(1, "Informe o nome da regra"),
    tipo_valor: z.enum(["fixo", "variavel"], "Selecione o tipo de valor"),
    valor_fixo: z
      .number("Informe o valor fixo")
      .positive("Informe um valor maior que zero")
      .nullable(),
    // Usado na projeção enquanto a conta variável não tem histórico real
    // (RF12-RF15, spec 034).
    valor_estimado: z
      .number("Informe o valor estimado")
      .positive("Informe um valor maior que zero")
      .nullable(),
    dia_vencimento: z
      .number("Informe o dia de vencimento")
      .int("Informe um dia entre 1 e 31")
      .min(1, "Informe um dia entre 1 e 31")
      .max(31, "Informe um dia entre 1 e 31"),
    frequencia: z.enum(
      ["mensal", "quinzenal", "semanal", "anual"],
      "Selecione a frequência"
    ),
    data_inicio: z.string().date("Informe a data de início"),
    data_fim: z.string().date("Informe uma data válida").nullable(),
    ativo: z.boolean(),
    // Entra na reserva mínima de Investimentos (spec 037, ADR-004). Opcional:
    // ausente = não altera (ex.: toggle de ativo).
    essencial: z.boolean().optional(),
  })
  .refine((data) => data.tipo_valor !== "fixo" || data.valor_fixo !== null, {
    message: "Informe o valor fixo para uma regra de valor fixo",
    path: ["valor_fixo"],
  })
  .refine((data) => data.tipo_valor === "variavel" || data.valor_estimado === null, {
    message: "Valor estimado só se aplica a contas variáveis",
    path: ["valor_estimado"],
  });

export type RecurringRuleInput = z.infer<typeof RecurringRuleInputSchema>;

export const RecurringRuleSchema = z.object({
  id: z.string(),
  categoria_id: z.string(),
  nome: z.string(),
  tipo_valor: z.enum(["fixo", "variavel"]),
  valor_fixo: z.number().nullable(),
  valor_estimado: z.number().nullable().default(null),
  dia_vencimento: z.number(),
  frequencia: z.enum(["mensal", "quinzenal", "semanal", "anual"]),
  data_inicio: z.string(),
  data_fim: z.string().nullable(),
  ativo: z.boolean(),
  essencial: z.boolean().default(false),
  created_at: z.string(),
});

export type RecurringRule = z.infer<typeof RecurringRuleSchema>;
