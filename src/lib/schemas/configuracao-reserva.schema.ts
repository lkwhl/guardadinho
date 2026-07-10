import { z } from "zod";

export const ConfiguracaoReservaInputSchema = z.object({
  meta_percentual: z
    .number("Informe o percentual de meta")
    .min(0, "Informe um percentual entre 0 e 1")
    .max(1, "Informe um percentual entre 0 e 1"),
});

export type ConfiguracaoReservaInput = z.infer<typeof ConfiguracaoReservaInputSchema>;

export const ConfiguracaoReservaSchema = z.object({
  meta_percentual: z.number(),
});

export type ConfiguracaoReserva = z.infer<typeof ConfiguracaoReservaSchema>;
