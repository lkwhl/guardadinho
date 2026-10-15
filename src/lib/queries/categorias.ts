import { z } from "zod";

import { CategoriaSchema } from "@/lib/schemas/categoria.schema";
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
