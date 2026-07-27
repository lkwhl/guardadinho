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
  created_at: z.string(),
});

export type Transacao = z.infer<typeof TransacaoSchema>;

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
