import { z } from "zod";

/**
 * Schema do formulário: percentuais na escala "0-100" (o que o usuário
 * digita, ex.: 11 = 11%). `valor_prolabore` já é reais (sem conversão de
 * escala). `exigeVigenciaInicio` é true só quando não existe nenhuma
 * vigência anterior a fechar (RF09) — nesse caso o próprio usuário escolhe
 * a data de início; caso contrário o campo não é exibido/exigido e o Route
 * Handler decide a data (RF08/ADR-002, spec 003).
 */
export function criarPjTaxConfigFormSchema(exigeVigenciaInicio: boolean) {
  return z
    .object({
      inss_percentual: z
        .number("Informe o percentual de INSS")
        .min(0.01, "Informe um percentual maior que zero")
        .max(100, "Informe um percentual até 100"),
      simples_percentual: z
        .number("Informe o percentual do Simples Nacional")
        .min(0.01, "Informe um percentual maior que zero")
        .max(100, "Informe um percentual até 100"),
      valor_prolabore: z
        .number("Informe o valor do pró-labore")
        .positive("Informe um valor maior que zero"),
      vigencia_inicio: z.string().date("Informe uma data válida").nullable(),
    })
    .refine((data) => !exigeVigenciaInicio || data.vigencia_inicio !== null, {
      message: "Informe a data de início da primeira vigência",
      path: ["vigencia_inicio"],
    });
}

export type PjTaxConfigForm = z.infer<
  ReturnType<typeof criarPjTaxConfigFormSchema>
>;

/**
 * Schema do Route Handler: percentuais já na escala "0-1" (fração
 * decimal), como persistido no banco (RF11 da spec 003). `valor_prolabore`
 * é reais. `vigencia_inicio` só é respeitado pela action quando não há
 * vigência vigente a fechar.
 */
export const PjTaxConfigInputSchema = z.object({
  inss_percentual: z
    .number()
    .min(0, "Percentual inválido")
    .max(1, "Percentual inválido"),
  simples_percentual: z
    .number()
    .min(0, "Percentual inválido")
    .max(1, "Percentual inválido"),
  valor_prolabore: z.number().positive("Informe um valor maior que zero"),
  vigencia_inicio: z.string().date().nullable().optional(),
});

export type PjTaxConfigInput = z.infer<typeof PjTaxConfigInputSchema>;

export const PjTaxConfigSchema = z.object({
  id: z.string(),
  vigencia_inicio: z.string(),
  vigencia_fim: z.string().nullable(),
  inss_percentual: z.number(),
  simples_percentual: z.number(),
  valor_prolabore: z.number(),
  created_at: z.string(),
});

export type PjTaxConfig = z.infer<typeof PjTaxConfigSchema>;
