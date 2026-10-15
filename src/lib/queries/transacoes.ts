import { z } from "zod";

import { TransacaoSchema, type Transacao } from "@/lib/schemas/transacao.schema";
import { createClient } from "@/lib/supabase/server";
import { mesAtualSaoPaulo } from "@/lib/utils";

const COLUNAS =
  "id, categoria_id, recurring_rule_id, income_source_id, divida_id, data, mes_referencia, valor, valor_liquido, valor_projetado, tipo, pago, origem, fonte_tipo, descricao, created_at";

/** Lista as transações de um mês, ordenadas por data. */
export async function listarTransacoesPorMes(mesReferencia: string): Promise<Transacao[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transactions")
    .select(COLUNAS)
    .eq("mes_referencia", mesReferencia)
    .order("data", { ascending: true });

  if (error) throw error;
  return z.array(TransacaoSchema).parse(data);
}

/**
 * Conta quantas transações de receita não pagas e geradas seriam afetadas por
 * uma edição em massa (RF02, spec 014) — mesmos filtros da RPC
 * `fn_editar_receita_em_massa`, mas só leitura. `incomeSourceId = null`
 * representa a opção "Cenário (sem fonte)" (ADR-B, spec 014).
 */
export async function contarReceitasElegiveisEmMassa(
  incomeSourceId: string | null,
  mesInicio: string,
  mesFim: string
): Promise<number> {
  const mesInicioEfetivo =
    mesInicio > mesAtualSaoPaulo() ? mesInicio : mesAtualSaoPaulo();

  if (mesFim < mesInicioEfetivo) return 0;

  const supabase = await createClient();
  let query = supabase
    .from("transactions")
    .select("id", { count: "exact", head: true })
    .eq("tipo", "receita")
    .eq("origem", "gerado")
    .eq("pago", false)
    .gte("mes_referencia", mesInicioEfetivo)
    .lte("mes_referencia", mesFim);

  query =
    incomeSourceId === null
      ? query.is("income_source_id", null)
      : query.eq("income_source_id", incomeSourceId);

  const { count, error } = await query;
  if (error) throw error;
  return count ?? 0;
}

/**
 * Lista todas as transações geradas e não pagas a partir do mês atual, de
 * qualquer mês/tipo/origem (RF01, spec 016) — base da tela de gerenciar/excluir
 * projeções em massa.
 */
export async function listarProjecoesElegiveis(): Promise<Transacao[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transactions")
    .select(COLUNAS)
    .eq("origem", "gerado")
    .eq("pago", false)
    .gte("mes_referencia", mesAtualSaoPaulo())
    .order("mes_referencia", { ascending: true })
    .order("data", { ascending: true });

  if (error) throw error;
  return z.array(TransacaoSchema).parse(data);
}
