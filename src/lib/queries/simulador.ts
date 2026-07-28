import { z } from "zod";

import {
  AlteracaoSchema,
  CenarioSchema,
  type Alteracao,
  type Cenario,
  type CenarioComAlteracoes,
  type CenarioResumo,
} from "@/lib/schemas/simulador.schema";
import { createClient } from "@/lib/supabase/server";

const COLUNAS_CENARIO = "id, nome, criado_em, atualizado_em";
const COLUNAS_ALTERACAO =
  "id, cenario_id, tipo, mes_inicio, nome, valor_parcela, quantidade_parcelas, divida_id, fonte_id, tipo_transacao, valor, recorrencia, mes_fim";

export async function contarCenarios(): Promise<number> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("simulador_cenarios")
    .select("id", { count: "exact", head: true });

  if (error) throw error;
  return count ?? 0;
}

/** Cenários do usuário com a quantidade de alterações de cada um (RF01/HU07). */
export async function listarCenariosComResumo(): Promise<CenarioResumo[]> {
  const supabase = await createClient();
  const { data: cenariosData, error: erroCenarios } = await supabase
    .from("simulador_cenarios")
    .select(COLUNAS_CENARIO)
    .order("criado_em", { ascending: false });

  if (erroCenarios) throw erroCenarios;
  const cenarios = z.array(CenarioSchema).parse(cenariosData);
  if (cenarios.length === 0) return [];

  const { data: alteracoesData, error: erroAlteracoes } = await supabase
    .from("simulador_alteracoes")
    .select("cenario_id")
    .in(
      "cenario_id",
      cenarios.map((c) => c.id)
    );

  if (erroAlteracoes) throw erroAlteracoes;

  const contagemPorCenario = new Map<string, number>();
  for (const linha of (alteracoesData ?? []) as { cenario_id: string }[]) {
    contagemPorCenario.set(
      linha.cenario_id,
      (contagemPorCenario.get(linha.cenario_id) ?? 0) + 1
    );
  }

  return cenarios.map((cenario) => ({
    ...cenario,
    quantidade_alteracoes: contagemPorCenario.get(cenario.id) ?? 0,
  }));
}

async function buscarCenarioPorId(id: string): Promise<Cenario | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("simulador_cenarios")
    .select(COLUNAS_CENARIO)
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  return data ? CenarioSchema.parse(data) : null;
}

export async function listarAlteracoes(cenarioId: string): Promise<Alteracao[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("simulador_alteracoes")
    .select(COLUNAS_ALTERACAO)
    .eq("cenario_id", cenarioId)
    .order("mes_inicio", { ascending: true });

  if (error) throw error;
  return z.array(AlteracaoSchema).parse(data);
}

/**
 * Cenário e todas as suas alterações (RF06). RLS garante que só cenários do
 * próprio `user_id` são retornados — um `id` de outro usuário resulta em
 * `null`, tratado como 404 pelo Route Handler.
 */
export async function buscarCenarioComAlteracoes(
  id: string
): Promise<CenarioComAlteracoes | null> {
  const cenario = await buscarCenarioPorId(id);
  if (!cenario) return null;

  const alteracoes = await listarAlteracoes(id);
  return { cenario, alteracoes };
}
