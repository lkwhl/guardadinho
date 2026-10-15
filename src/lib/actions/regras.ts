import { categoriaDeDespesaValida } from "@/lib/queries/categorias";
import type { SubtipoCategoria } from "@/lib/schemas/categoria.schema";
import {
  RecurringRuleSchema,
  type RecurringRule,
  type RecurringRuleInput,
} from "@/lib/schemas/regra.schema";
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

/**
 * Telas que restringem a categoria (Casa, spec 036 ADR-002) informam o
 * subtipo exigido; o servidor confere em vez de confiar no filtro do client.
 */
async function exigirCategoriaDoSubtipo(categoriaId: string, subtipo?: SubtipoCategoria) {
  if (subtipo && !(await categoriaDeDespesaValida(categoriaId, subtipo))) {
    throw new RegraError("Selecione uma categoria válida para esta tela.", 422);
  }
}

/**
 * `essencial` fica fora da RPC `fn_upsert_recurring_rule` (spec 037): é uma
 * marcação sem efeito na materialização, gravada logo após a regra.
 */
async function gravarEssencial(regra: RecurringRule, essencial?: boolean) {
  if (essencial === undefined || essencial === regra.essencial) return regra;

  const supabase = await createClient();
  const { error } = await supabase
    .from("recurring_rules")
    .update({ essencial })
    .eq("id", regra.id);

  if (error) throw new RegraError(ERRO_GENERICO_MSG, 503);
  return { ...regra, essencial };
}

export async function criarRegra(input: RecurringRuleInput, subtipo?: SubtipoCategoria) {
  await exigirCategoriaDoSubtipo(input.categoria_id, subtipo);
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

  return gravarEssencial(RecurringRuleSchema.parse(data), input.essencial);
}

export async function atualizarRegra(
  id: string,
  input: RecurringRuleInput,
  subtipo?: SubtipoCategoria
) {
  await exigirCategoriaDoSubtipo(input.categoria_id, subtipo);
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

  return gravarEssencial(RecurringRuleSchema.parse(data), input.essencial);
}
