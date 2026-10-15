import { RecurringRuleSchema, type RecurringRuleInput } from "@/lib/schemas/regra.schema";
import { createClient } from "@/lib/supabase/server";

const NOME_DUPLICADO_MSG =
  "Já existe uma regra recorrente com esse nome";
const ERRO_GENERICO_MSG =
  "Não foi possível salvar a regra recorrente. Tente novamente.";

export class RegraError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "RegraError";
    this.status = status;
  }
}

/**
 * Parâmetros da função RPC `fn_upsert_recurring_rule` (spec 013): grava a regra
 * e, na mesma transação de banco, materializa transações futuras que faltarem
 * (criação/reativação) ou propaga o novo valor para as já geradas e não pagas
 * (edição de valor_fixo) — nunca "melhor esforço" em TypeScript, para garantir
 * tudo-ou-nada (RF06/RNF-A).
 */
function paramsRpc(input: RecurringRuleInput, id: string | null) {
  return {
    p_id: id,
    p_categoria_id: input.categoria_id,
    p_nome: input.nome,
    p_tipo_valor: input.tipo_valor,
    p_valor_fixo: input.tipo_valor === "fixo" ? input.valor_fixo : null,
    p_valor_estimado: input.tipo_valor === "variavel" ? input.valor_estimado : null,
    p_dia_vencimento: input.dia_vencimento,
    p_frequencia: input.frequencia,
    p_data_inicio: input.data_inicio,
    p_data_fim: input.data_fim,
    p_ativo: input.ativo,
  };
}

export async function criarRegra(input: RecurringRuleInput) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new RegraError("Não autenticado", 401);
  }

  const { data, error } = await supabase.rpc(
    "fn_upsert_recurring_rule",
    paramsRpc(input, null)
  );

  if (error) {
    if (error.code === "23505") {
      throw new RegraError(NOME_DUPLICADO_MSG, 409);
    }
    throw new RegraError(ERRO_GENERICO_MSG, 503);
  }

  return RecurringRuleSchema.parse(data);
}

export async function atualizarRegra(id: string, input: RecurringRuleInput) {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "fn_upsert_recurring_rule",
    paramsRpc(input, id)
  );

  if (error) {
    if (error.code === "23505") {
      throw new RegraError(NOME_DUPLICADO_MSG, 409);
    }
    throw new RegraError(ERRO_GENERICO_MSG, 503);
  }

  return RecurringRuleSchema.parse(data);
}
