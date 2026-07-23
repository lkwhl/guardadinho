import { z } from "zod";

export const IncomeSourceInputSchema = z
  .object({
    nome: z.string().trim().min(1, "Informe o nome da fonte de renda"),
    categoria_id: z.string().min(1, "Selecione a categoria"),
    tipo: z.enum(
      ["nota_fiscal", "outro", "clt"],
      "Selecione o tipo da fonte de renda"
    ),
    tipo_valor: z.enum(["fixo", "variavel"], "Selecione o tipo de valor"),
    valor_bruto: z
      .number("Informe o valor bruto")
      .positive("Informe um valor maior que zero")
      .nullable(),
    valor_liquido: z
      .number("Informe o valor líquido")
      .positive("Informe um valor maior que zero")
      .nullable(),
    dia_recebimento: z
      .number("Informe o dia de recebimento")
      .int("Informe um dia entre 1 e 31")
      .min(1, "Informe um dia entre 1 e 31")
      .max(31, "Informe um dia entre 1 e 31"),
    ativo: z.boolean(),
  })
  .refine((data) => data.tipo_valor !== "fixo" || data.valor_bruto !== null, {
    message: "Informe o valor bruto para uma fonte de renda de valor fixo",
    path: ["valor_bruto"],
  })
  .refine((data) => data.tipo === "nota_fiscal" || data.tipo_valor === "fixo", {
    message: "Fontes do tipo CLT ou Outro só aceitam valor fixo",
    path: ["tipo_valor"],
  })
  .refine((data) => data.tipo === "nota_fiscal" || data.valor_liquido !== null, {
    message: "Informe o valor líquido para fontes do tipo CLT ou Outro",
    path: ["valor_liquido"],
  })
  .refine((data) => data.tipo !== "nota_fiscal" || data.valor_liquido === null, {
    message: "Fontes do tipo Nota fiscal não devem informar valor líquido",
    path: ["valor_liquido"],
  });

export type IncomeSourceInput = z.infer<typeof IncomeSourceInputSchema>;

export const IncomeSourceSchema = z.object({
  id: z.string(),
  nome: z.string(),
  categoria_id: z.string(),
  tipo: z.enum(["nota_fiscal", "outro", "clt"]),
  tipo_valor: z.enum(["fixo", "variavel"]),
  valor_bruto: z.number().nullable(),
  valor_liquido: z.number().nullable(),
  dia_recebimento: z.number(),
  ativo: z.boolean(),
  created_at: z.string(),
});

export type IncomeSource = z.infer<typeof IncomeSourceSchema>;
