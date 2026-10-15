import { z } from "zod";

import { DESCRICAO_MAX } from "@/lib/schemas/transacao.schema";

const valorOpcional = (mensagem: string) =>
  z.number(mensagem).min(0, "Informe zero ou mais").nullable();

/**
 * Configuração de Investimentos (spec 037, RF16), gravada em
 * `configuracao_reserva`. Meta e verba vazias = não configuradas.
 */
export const ConfiguracaoInvestimentosInputSchema = z.object({
  saldo_inicial: z.number("Informe o saldo inicial").min(0, "Informe zero ou mais"),
  meta_valor: valorOpcional("Informe a meta"),
  verba_mensal: valorOpcional("Informe a verba mensal"),
  dia_inicio_ciclo: z
    .number("Informe o dia de início")
    .int("Informe um dia entre 1 e 31")
    .min(1, "Informe um dia entre 1 e 31")
    .max(31, "Informe um dia entre 1 e 31"),
});

export type ConfiguracaoInvestimentosInput = z.infer<
  typeof ConfiguracaoInvestimentosInputSchema
>;

export const ConfiguracaoInvestimentosSchema = ConfiguracaoInvestimentosInputSchema;

export type ConfiguracaoInvestimentos = ConfiguracaoInvestimentosInput;

/** Resgate: só reduz o guardado, sem transação (spec 037, ADR-002). */
export const ResgateInputSchema = z.object({
  data: z.string().date("Informe a data"),
  valor: z.number("Informe o valor").positive("Informe um valor maior que zero"),
  descricao: z
    .string()
    .trim()
    .max(DESCRICAO_MAX, `Use no máximo ${DESCRICAO_MAX} caracteres`)
    .nullable(),
});

export type ResgateInput = z.infer<typeof ResgateInputSchema>;

export const ResgateSchema = z.object({
  id: z.string(),
  data: z.string(),
  valor: z.number(),
  descricao: z.string().nullable(),
  created_at: z.string(),
});

export type Resgate = z.infer<typeof ResgateSchema>;
