import type {
  ReceitaEmMassaInput,
  ReceitaEmMassaResultado,
} from "@/lib/schemas/receita-em-massa.schema";
import { createClient } from "@/lib/supabase/server";

const VALOR_LIQUIDO_OBRIGATORIO_MSG =
  "Informe o valor líquido para transações CLT/Outro no período selecionado.";
const VIGENCIA_AUSENTE_MSG =
  "Nenhuma configuração tributária vigente para um dos meses selecionados.";
const ERRO_GENERICO_MSG =
  "Não foi possível editar as transações em massa. Tente novamente.";

export class ReceitaEmMassaError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ReceitaEmMassaError";
    this.status = status;
  }
}

/**
 * Edita em massa o valor de receitas projetadas (spec 014) via a função RPC
 * `fn_editar_receita_em_massa` — grava todas as transações elegíveis numa
 * única transação de banco (RF07/RNF-A: tudo ou nada), recalculando
 * `valor_liquido` por vigência para fontes `nota_fiscal` (ou `fonte_tipo`
 * nulo) e usando o líquido informado para fontes `mei`/`outro`/`clt`
 * (RF04/RF05, spec 024).
 */
export async function editarReceitaEmMassa(
  input: ReceitaEmMassaInput
): Promise<ReceitaEmMassaResultado> {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("fn_editar_receita_em_massa", {
    p_income_source_id: input.income_source_id,
    p_mes_inicio: input.mes_inicio,
    p_mes_fim: input.mes_fim,
    p_valor: input.valor,
    p_valor_liquido: input.valor_liquido ?? null,
  });

  if (error) {
    if (error.code === "GA001") {
      throw new ReceitaEmMassaError(VALOR_LIQUIDO_OBRIGATORIO_MSG, 400);
    }
    if (error.code === "GA002") {
      throw new ReceitaEmMassaError(VIGENCIA_AUSENTE_MSG, 409);
    }
    throw new ReceitaEmMassaError(ERRO_GENERICO_MSG, 503);
  }

  return { transacoes_atualizadas: data as number };
}
