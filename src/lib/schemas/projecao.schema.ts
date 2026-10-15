import { z } from "zod";

export const CenarioSchema = z
  .object({
    tipo: z.enum(["nota_fiscal", "mei", "outro", "clt"]).optional(),
    valor_bruto: z
      .number("Informe o valor total da nota")
      .positive("Informe um valor maior que zero")
      .nullable()
      .optional(),
    valor_liquido: z
      .number("Informe o valor líquido")
      .positive("Informe um valor maior que zero")
      .nullable()
      .optional(),
    categoria_id: z.string().min(1, "Selecione a categoria"),
  })
  .refine(
    (data) => (data.tipo ?? "nota_fiscal") !== "nota_fiscal" || (data.valor_bruto ?? null) !== null,
    {
      message: "Informe o valor total da nota para um cenário de PJ (ME)",
      path: ["valor_bruto"],
    }
  )
  .refine(
    (data) => (data.tipo ?? "nota_fiscal") === "nota_fiscal" || (data.valor_liquido ?? null) !== null,
    {
      message: "Informe o valor líquido para um cenário de MEI, CLT ou Outros",
      path: ["valor_liquido"],
    }
  );

export type Cenario = z.infer<typeof CenarioSchema>;

export const MaterializarProjecaoInputSchema = z.object({
  meses: z
    .number("Informe quantos meses projetar")
    .int("Informe um número inteiro de meses")
    .min(1, "Informe de 1 a 12 meses")
    .max(12, "Informe de 1 a 12 meses"),
  mes_inicial: z
    .string()
    .regex(/^\d{4}-\d{2}$/, "Informe um mês válido")
    .optional(),
  cenario: CenarioSchema.nullable().optional(),
});

export type MaterializarProjecaoInput = z.infer<
  typeof MaterializarProjecaoInputSchema
>;

export interface MaterializarProjecaoResultado {
  transacoes_criadas: number;
  avisos: string[];
}
