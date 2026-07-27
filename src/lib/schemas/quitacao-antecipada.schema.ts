import { z } from "zod";

export const EstrategiaQuitacaoAntecipadaSchema = z.enum([
  "manter_valor_parcela",
  "manter_quantidade_parcelas",
]);

export type EstrategiaQuitacaoAntecipada = z.infer<
  typeof EstrategiaQuitacaoAntecipadaSchema
>;

export const QuitacaoAntecipadaInputSchema = z.object({
  valor: z
    .number("Informe o valor")
    .positive("Informe um valor maior que zero"),
  estrategia: EstrategiaQuitacaoAntecipadaSchema.optional(),
  transacao_id: z.string().optional(),
});

export type QuitacaoAntecipadaInput = z.infer<typeof QuitacaoAntecipadaInputSchema>;
