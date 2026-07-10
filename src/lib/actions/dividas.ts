import { DividaSchema, type DividaInput } from "@/lib/schemas/divida.schema";
import { createClient } from "@/lib/supabase/server";

const ERRO_GENERICO_MSG = "Não foi possível salvar a dívida. Tente novamente.";

const COLUNAS =
  "id, categoria_id, nome, valor_parcela, quantidade_parcelas, dia_vencimento, data_inicio, ativo, created_at";

export class DividaError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "DividaError";
    this.status = status;
  }
}

function linhaParaGravar(input: DividaInput) {
  return {
    categoria_id: input.categoria_id,
    nome: input.nome,
    valor_parcela: input.valor_parcela,
    quantidade_parcelas: input.quantidade_parcelas,
    dia_vencimento: input.dia_vencimento,
    data_inicio: input.data_inicio,
    ativo: input.ativo,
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

  const { data, error } = await supabase
    .from("dividas")
    .insert({ ...linhaParaGravar(input), user_id: user.id })
    .select(COLUNAS)
    .single();

  if (error) {
    throw new DividaError(ERRO_GENERICO_MSG, 503);
  }

  return DividaSchema.parse(data);
}

export async function atualizarDivida(id: string, input: DividaInput) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("dividas")
    .update(linhaParaGravar(input))
    .eq("id", id)
    .select(COLUNAS)
    .single();

  if (error) {
    throw new DividaError(ERRO_GENERICO_MSG, 503);
  }

  return DividaSchema.parse(data);
}
