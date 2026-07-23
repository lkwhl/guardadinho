import { z } from "zod";

import {
  calcularReceitaLiquida,
  type ReceitaLiquidaResultado,
} from "@/lib/actions/calcular-receita-liquida";
import { buscarVigenciaPara } from "@/lib/queries/pj-tax-config";
import { TransacaoSchema, type Transacao } from "@/lib/schemas/transacao.schema";
import { createClient } from "@/lib/supabase/server";

const COLUNAS =
  "id, categoria_id, recurring_rule_id, income_source_id, divida_id, data, mes_referencia, valor, valor_liquido, valor_projetado, tipo, pago, origem, fonte_tipo, created_at";

export interface TransacaoComDetalhamento extends Transacao {
  detalhamento: ReceitaLiquidaResultado | null;
}

/**
 * Lista as transações de um mês, com o detalhamento de receita (INSS,
 * Simples, pró-labore líquido, distribuição de lucros) recalculado a
 * partir da `pj_tax_config` vigente naquele `mes_referencia` — nunca
 * persistido (RF09/ADR-002, spec 005).
 */
export async function listarTransacoesPorMes(
  mesReferencia: string
): Promise<TransacaoComDetalhamento[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transactions")
    .select(COLUNAS)
    .eq("mes_referencia", mesReferencia)
    .order("data", { ascending: true });

  if (error) throw error;
  const transacoes = z.array(TransacaoSchema).parse(data);

  if (transacoes.length === 0) return [];

  const config = await buscarVigenciaPara(mesReferencia);

  return transacoes.map((transacao) => ({
    ...transacao,
    detalhamento:
      transacao.tipo === "receita" &&
      (transacao.fonte_tipo === null || transacao.fonte_tipo === "nota_fiscal") &&
      config
        ? calcularReceitaLiquida(transacao.valor, config)
        : null,
  }));
}
