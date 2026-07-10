import { z } from "zod";

export const SimularCompraInputSchema = z.object({
  nome: z.string().trim().min(1, "Informe o nome da compra"),
  valor_total: z
    .number("Informe o valor total")
    .positive("Informe um valor maior que zero"),
  categoria_id: z.string().min(1, "Selecione a categoria"),
  num_itens: z
    .number()
    .int("Informe um número inteiro de itens")
    .min(2, "Informe ao menos 2 itens")
    .max(12, "Informe até 12 itens")
    .nullable()
    .optional(),
});

export type SimularCompraInput = z.infer<typeof SimularCompraInputSchema>;

export interface PlanoCompra {
  tipo: "a_vista" | "fracionado";
  num_parcelas: number;
  valor_por_parcela: number;
  mes_conclusao: string;
  viavel: boolean;
  recomendado: boolean;
}

export interface SimularCompraResultado {
  planos: PlanoCompra[];
  aviso: string | null;
}
