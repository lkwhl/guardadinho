import { z } from "zod";

import { PjTaxConfigSchema } from "@/lib/schemas/pj-tax-config.schema";
import { createClient } from "@/lib/supabase/server";

const COLUNAS =
  "id, vigencia_inicio, vigencia_fim, inss_percentual, simples_percentual, valor_prolabore, created_at";

export async function buscarVigenciasTributarias() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pj_tax_config")
    .select(COLUNAS)
    .order("vigencia_inicio", { ascending: false });

  if (error) throw error;
  const vigencias = z.array(PjTaxConfigSchema).parse(data);

  return {
    atual: vigencias.find((v) => v.vigencia_fim === null) ?? null,
    historico: vigencias.filter((v) => v.vigencia_fim !== null),
  };
}

/**
 * Vigência tributária aplicável a um `mes_referencia` ("YYYY-MM") — usa o
 * primeiro dia do mês como referência de comparação (skill `database`:
 * `vigencia_inicio <= mes AND (vigencia_fim IS NULL OR vigencia_fim >= mes)`).
 * Nunca a vigência atual do momento da consulta — a vigente NAQUELE mês
 * (RNF01 da spec 005 / RF05 do PRD).
 */
export async function buscarVigenciaPara(mesReferencia: string) {
  const supabase = await createClient();
  const primeiroDia = `${mesReferencia}-01`;

  const { data, error } = await supabase
    .from("pj_tax_config")
    .select(COLUNAS)
    .lte("vigencia_inicio", primeiroDia)
    .or(`vigencia_fim.is.null,vigencia_fim.gte.${primeiroDia}`)
    .order("vigencia_inicio", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data ? PjTaxConfigSchema.parse(data) : null;
}
