import { z } from "zod";

import { CategoriaSchema, type SubtipoCategoria } from "@/lib/schemas/categoria.schema";
import { createClient } from "@/lib/supabase/server";

export async function listarCategorias() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id, nome, tipo, subtipo, created_at")
    .order("tipo", { ascending: true })
    .order("nome", { ascending: true });

  if (error) throw error;
  return z.array(CategoriaSchema).parse(data);
}

/** Categoria do usuário (RLS) ou `null` se não existir. */
export async function buscarCategoria(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id, nome, tipo, subtipo, created_at")
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  return data ? CategoriaSchema.parse(data) : null;
}

/**
 * Valida que a categoria é de despesa do usuário e, se informado, do
 * subtipo exigido — usado por telas que restringem a categoria (Casa,
 * spec 036 ADR-002; Investimentos, spec 037). Nunca confia só no filtro do
 * client.
 */
export async function categoriaDeDespesaValida(
  id: string,
  subtipoExigido?: SubtipoCategoria
): Promise<boolean> {
  const categoria = await buscarCategoria(id);
  if (!categoria || categoria.tipo !== "despesa") return false;
  return !subtipoExigido || categoria.subtipo === subtipoExigido;
}
