import { RecurringRuleSchema, type RecurringRuleInput } from "@/lib/schemas/regra.schema";
import { createClient } from "@/lib/supabase/server";

const NOME_DUPLICADO_MSG =
  "Já existe uma regra recorrente com esse nome";
const ERRO_GENERICO_MSG =
  "Não foi possível salvar a regra recorrente. Tente novamente.";

const COLUNAS =
  "id, categoria_id, nome, tipo_valor, valor_fixo, dia_vencimento, frequencia, data_inicio, data_fim, ativo, created_at";

export class RegraError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "RegraError";
    this.status = status;
  }
}

function linhaParaGravar(input: RecurringRuleInput) {
  return {
    categoria_id: input.categoria_id,
    nome: input.nome,
    tipo_valor: input.tipo_valor,
    valor_fixo: input.tipo_valor === "fixo" ? input.valor_fixo : null,
    dia_vencimento: input.dia_vencimento,
    frequencia: input.frequencia,
    data_inicio: input.data_inicio,
    data_fim: input.data_fim,
    ativo: input.ativo,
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

  const { data, error } = await supabase
    .from("recurring_rules")
    .insert({ ...linhaParaGravar(input), user_id: user.id })
    .select(COLUNAS)
    .single();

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
  const { data, error } = await supabase
    .from("recurring_rules")
    .update(linhaParaGravar(input))
    .eq("id", id)
    .select(COLUNAS)
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new RegraError(NOME_DUPLICADO_MSG, 409);
    }
    throw new RegraError(ERRO_GENERICO_MSG, 503);
  }

  return RecurringRuleSchema.parse(data);
}
