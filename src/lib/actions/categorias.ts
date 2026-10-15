import { CategoriaSchema, type CategoriaInput } from "@/lib/schemas/categoria.schema";
import { createClient } from "@/lib/supabase/server";

const COLUNAS = "id, nome, tipo, subtipo, created_at";
const NOME_DUPLICADO_MSG =
  "Já existe uma categoria com esse nome para este tipo";
const CATEGORIA_EM_USO_MSG =
  "Esta categoria está em uso e não pode ser excluída";
const ERRO_GENERICO_MSG =
  "Não foi possível salvar a categoria. Tente novamente.";

/**
 * Erro de domínio de categorias, já com a mensagem amigável e o status HTTP
 * a propagar — nunca o erro cru do Postgres (skill seguranca/convencoes).
 */
export class CategoriaError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "CategoriaError";
    this.status = status;
  }
}

export async function criarCategoria(input: CategoriaInput) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new CategoriaError("Não autenticado", 401);
  }

  const { data, error } = await supabase
    .from("categories")
    .insert({
      nome: input.nome,
      tipo: input.tipo,
      subtipo: input.subtipo,
      user_id: user.id,
    })
    .select(COLUNAS)
    .single();

  if (error) {
    // 23505 — ADR-002 (spec 002): unique (user_id, tipo, nome).
    if (error.code === "23505") {
      throw new CategoriaError(NOME_DUPLICADO_MSG, 409);
    }
    throw new CategoriaError(ERRO_GENERICO_MSG, 503);
  }

  return CategoriaSchema.parse(data);
}

export async function atualizarCategoria(id: string, input: CategoriaInput) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .update({ nome: input.nome, tipo: input.tipo, subtipo: input.subtipo })
    .eq("id", id)
    .select(COLUNAS)
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new CategoriaError(NOME_DUPLICADO_MSG, 409);
    }
    throw new CategoriaError(ERRO_GENERICO_MSG, 503);
  }

  return CategoriaSchema.parse(data);
}

export async function excluirCategoria(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("categories").delete().eq("id", id);

  if (error) {
    // 23503 — ADR-003 (spec 002): FK RESTRICT de recurring_rules/transactions.
    if (error.code === "23503") {
      throw new CategoriaError(CATEGORIA_EM_USO_MSG, 409);
    }
    throw new CategoriaError(
      "Não foi possível excluir a categoria. Tente novamente.",
      503
    );
  }
}
