import { z } from "zod";

export const DividaInputSchema = z.object({
  categoria_id: z.string().min(1, "Selecione a categoria"),
  nome: z.string().trim().min(1, "Informe o nome da dívida"),
  valor_parcela: z
    .number("Informe o valor da parcela")
    .positive("Informe um valor maior que zero"),
  quantidade_parcelas: z
    .number("Informe a quantidade de parcelas")
    .int("Informe um número inteiro de parcelas")
    .min(1, "Informe ao menos 1 parcela"),
  dia_vencimento: z
    .number("Informe o dia de vencimento")
    .int("Informe um dia entre 1 e 31")
    .min(1, "Informe um dia entre 1 e 31")
    .max(31, "Informe um dia entre 1 e 31"),
  data_inicio: z.string().date("Informe a data de início"),
  ativo: z.boolean(),
});

export type DividaInput = z.infer<typeof DividaInputSchema>;

export const DividaSchema = z.object({
  id: z.string(),
  categoria_id: z.string(),
  nome: z.string(),
  valor_parcela: z.number(),
  quantidade_parcelas: z.number(),
  dia_vencimento: z.number(),
  data_inicio: z.string(),
  ativo: z.boolean(),
  created_at: z.string(),
});

export type Divida = z.infer<typeof DividaSchema>;
