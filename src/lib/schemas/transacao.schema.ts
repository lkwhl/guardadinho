import { z } from "zod";

export const TransacaoSchema = z.object({
  id: z.string(),
  categoria_id: z.string(),
  recurring_rule_id: z.string().nullable(),
  income_source_id: z.string().nullable(),
  divida_id: z.string().nullable(),
  data: z.string(),
  mes_referencia: z.string(),
  valor: z.number(),
  valor_liquido: z.number().nullable(),
  valor_projetado: z.number().nullable(),
  tipo: z.enum(["receita", "despesa"]),
  pago: z.boolean(),
  origem: z.enum(["manual", "gerado"]),
  fonte_tipo: z.enum(["nota_fiscal", "mei", "outro", "clt"]).nullable(),
  // Identifica despesas avulsas (spec 036, ADR-004).
  descricao: z.string().nullable(),
  created_at: z.string(),
});

export type Transacao = z.infer<typeof TransacaoSchema>;

/** Limite da coluna `transactions.descricao` (spec 036, RNF05). */
export const DESCRICAO_MAX = 120;

/**
 * Despesa avulsa: `origem = manual`, sem regra, dívida nem fonte de renda
 * (spec 036, ADR-003). `pago` só é enviado como `true` pelo aporte avulso
 * (spec 037); a Casa sempre cria a pagar.
 */
export const AvulsaInputSchema = z.object({
  categoria_id: z.string().min(1, "Selecione a categoria"),
  data: z.string().date("Informe a data"),
  valor: z.number("Informe o valor").positive("Informe um valor maior que zero"),
  descricao: z
    .string()
    .trim()
    .max(DESCRICAO_MAX, `Use no máximo ${DESCRICAO_MAX} caracteres`)
    .nullable(),
  pago: z.boolean(),
});

export type AvulsaInput = z.infer<typeof AvulsaInputSchema>;

export const AvulsaEdicaoInputSchema = AvulsaInputSchema.omit({ pago: true });

export type AvulsaEdicaoInput = z.infer<typeof AvulsaEdicaoInputSchema>;

export const MarcarComoPagaInputSchema = z.object({
  valor: z
    .number("Informe o valor")
    .positive("Informe um valor maior que zero")
    .optional(),
  valor_liquido: z
    .number("Informe o valor líquido")
    .positive("Informe um valor maior que zero")
    .optional(),
});

export type MarcarComoPagaInput = z.infer<typeof MarcarComoPagaInputSchema>;

export const ExcluirProjecoesInputSchema = z.object({
  ids: z.array(z.string()).min(1, "Selecione ao menos uma transação"),
});

export type ExcluirProjecoesInput = z.infer<typeof ExcluirProjecoesInputSchema>;
