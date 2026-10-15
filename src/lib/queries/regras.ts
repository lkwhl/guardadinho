import { z } from "zod";

import { RecurringRuleSchema } from "@/lib/schemas/regra.schema";
import { createClient } from "@/lib/supabase/server";

const COLUNAS =
  "id, categoria_id, nome, tipo_valor, valor_fixo, valor_estimado, dia_vencimento, frequencia, data_inicio, data_fim, ativo, essencial, created_at";

export async function listarRegras() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recurring_rules")
    .select(COLUNAS)
    .order("nome", { ascending: true });

  if (error) throw error;
  return z.array(RecurringRuleSchema).parse(data);
}
