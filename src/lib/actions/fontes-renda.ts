import { IncomeSourceSchema, type IncomeSourceInput } from "@/lib/schemas/fonte-renda.schema";
import { createClient } from "@/lib/supabase/server";

const NOME_DUPLICADO_MSG = "Já existe uma fonte de renda com esse nome";
const ERRO_GENERICO_MSG =
  "Não foi possível salvar a fonte de renda. Tente novamente.";

const COLUNAS =
  "id, nome, categoria_id, tipo, tipo_valor, valor_bruto, valor_liquido, dia_recebimento, ativo, created_at";

export class FonteRendaError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "FonteRendaError";
    this.status = status;
  }
}

function linhaParaGravar(input: IncomeSourceInput) {
  return {
    nome: input.nome,
    categoria_id: input.categoria_id,
    tipo: input.tipo,
    tipo_valor: input.tipo_valor,
    valor_bruto:
      input.tipo === "nota_fiscal" && input.tipo_valor === "fixo" ? input.valor_bruto : null,
    valor_liquido:
      input.tipo !== "nota_fiscal" && input.tipo_valor === "fixo" ? input.valor_liquido : null,
    dia_recebimento: input.dia_recebimento,
    ativo: input.ativo,
  };
}

export async function criarFonteRenda(input: IncomeSourceInput) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new FonteRendaError("Não autenticado", 401);
  }

  const { data, error } = await supabase
    .from("income_sources")
    .insert({ ...linhaParaGravar(input), user_id: user.id })
    .select(COLUNAS)
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new FonteRendaError(NOME_DUPLICADO_MSG, 409);
    }
    throw new FonteRendaError(ERRO_GENERICO_MSG, 503);
  }

  return IncomeSourceSchema.parse(data);
}

export async function atualizarFonteRenda(id: string, input: IncomeSourceInput) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("income_sources")
    .update(linhaParaGravar(input))
    .eq("id", id)
    .select(COLUNAS)
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new FonteRendaError(NOME_DUPLICADO_MSG, 409);
    }
    throw new FonteRendaError(ERRO_GENERICO_MSG, 503);
  }

  return IncomeSourceSchema.parse(data);
}
