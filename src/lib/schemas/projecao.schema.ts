import { z } from "zod";

export const CenarioSchema = z.object({
  valor_bruto: z.number("Informe o valor bruto").positive("Informe um valor maior que zero"),
  categoria_id: z.string().min(1, "Selecione a categoria"),
});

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

export const AnaliseIAInputSchema = z.object({
  mes_inicial: z
    .string()
    .regex(/^\d{4}-\d{2}$/, "Informe um mês válido")
    .optional(),
  meses: z
    .number()
    .int("Informe um número inteiro de meses")
    .min(1, "Informe de 1 a 12 meses")
    .max(12, "Informe de 1 a 12 meses")
    .optional(),
});

export type AnaliseIAInput = z.infer<typeof AnaliseIAInputSchema>;
