import { z } from "zod";

export const ReceitaEmMassaInputSchema = z
  .object({
    income_source_id: z.string().nullable(),
    mes_inicio: z.string().regex(/^\d{4}-\d{2}$/, "Informe um mês inicial válido"),
    mes_fim: z.string().regex(/^\d{4}-\d{2}$/, "Informe um mês final válido"),
    valor: z.number("Informe o valor").positive("Informe um valor maior que zero"),
    valor_liquido: z
      .number("Informe o valor líquido")
      .positive("Informe um valor maior que zero")
      .nullable()
      .optional(),
  })
  .refine((data) => data.mes_fim >= data.mes_inicio, {
    message: "O mês final deve ser igual ou posterior ao mês inicial",
    path: ["mes_fim"],
  });

export type ReceitaEmMassaInput = z.infer<typeof ReceitaEmMassaInputSchema>;

export interface ReceitaEmMassaPreview {
  quantidade: number;
}

export interface ReceitaEmMassaResultado {
  transacoes_atualizadas: number;
}
