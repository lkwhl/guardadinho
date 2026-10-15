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
  // Entra na reserva mínima de Investimentos (spec 037, ADR-004). Opcional:
  // ausente = não altera (ex.: toggle de ativo).
  essencial: z.boolean().optional(),
});

export type DividaInput = z.infer<typeof DividaInputSchema>;

/**
 * Edição de dívida com o par "parcelas pagas / total" (spec 032, RF15-RF17).
 * `parcelas_pagas` inclui as confirmadas no app + as pagas fora dele; a
 * regra "pagas ≥ confirmadas" (RF16) e "só ativas em aberto" (RF18) depende
 * do estado no banco e é validada na RPC `fn_editar_parcelas_divida`.
 */
export const DividaEdicaoInputSchema = DividaInputSchema.extend({
  parcelas_pagas: z
    .number("Informe as parcelas pagas")
    .int("Informe um número inteiro de parcelas")
    .min(0, "Informe zero ou mais parcelas pagas"),
}).refine((data) => data.parcelas_pagas <= data.quantidade_parcelas, {
  message: "Parcelas pagas não pode ser maior que o total de parcelas",
  path: ["parcelas_pagas"],
});

export type DividaEdicaoInput = z.infer<typeof DividaEdicaoInputSchema>;

export const DividaSchema = z.object({
  id: z.string(),
  categoria_id: z.string(),
  nome: z.string(),
  valor_parcela: z.number(),
  quantidade_parcelas: z.number(),
  dia_vencimento: z.number(),
  data_inicio: z.string(),
  ativo: z.boolean(),
  // Parcelas pagas antes/fora do app, sem transação (spec 032, ADR-005).
  // Default 0: RPCs antigas (fn_upsert_divida etc.) podem devolver a linha
  // sem a coluna, dependendo de como montam o retorno.
  parcelas_pagas_ajuste: z.number().default(0),
  essencial: z.boolean().default(false),
  created_at: z.string(),
});

export type Divida = z.infer<typeof DividaSchema>;
