import { z } from "zod";

import { IncomeSourceSchema } from "@/lib/schemas/fonte-renda.schema";
import { createClient } from "@/lib/supabase/server";

const COLUNAS =
  "id, nome, categoria_id, tipo, tipo_valor, valor_bruto, valor_liquido, dia_recebimento, ativo, created_at";

export async function listarFontesRenda() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("income_sources")
    .select(COLUNAS)
    .order("nome", { ascending: true });

  if (error) throw error;
  return z.array(IncomeSourceSchema).parse(data);
}
