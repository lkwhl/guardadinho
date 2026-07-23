import { DividaSchema, type DividaInput } from "@/lib/schemas/divida.schema";
import { createClient } from "@/lib/supabase/server";

const ERRO_GENERICO_MSG = "Não foi possível salvar a dívida. Tente novamente.";

export class DividaError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "DividaError";
    this.status = status;
  }
}

/**
 * Parâmetros da função RPC `fn_upsert_divida` (spec 013): grava a dívida e, na
 * mesma transação de banco, materializa parcelas futuras que faltarem
 * (criação/reativação) ou propaga o novo valor da parcela para as já geradas e
 * não pagas (edição de valor_parcela) — tudo-ou-nada (RF06/RNF-A).
 */
function paramsRpc(input: DividaInput, id: string | null) {
  return {
    p_id: id,
    p_categoria_id: input.categoria_id,
    p_nome: input.nome,
    p_valor_parcela: input.valor_parcela,
    p_quantidade_parcelas: input.quantidade_parcelas,
    p_dia_vencimento: input.dia_vencimento,
    p_data_inicio: input.data_inicio,
    p_ativo: input.ativo,
  };
}

export async function criarDivida(input: DividaInput) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new DividaError("Não autenticado", 401);
  }

  const { data, error } = await supabase.rpc("fn_upsert_divida", paramsRpc(input, null));

  if (error) {
    throw new DividaError(ERRO_GENERICO_MSG, 503);
  }

  return DividaSchema.parse(data);
}

export async function atualizarDivida(id: string, input: DividaInput) {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("fn_upsert_divida", paramsRpc(input, id));

  if (error) {
    throw new DividaError(ERRO_GENERICO_MSG, 503);
  }

  return DividaSchema.parse(data);
}
