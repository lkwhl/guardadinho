import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";

import { DividaSchema, type Divida } from "@/lib/schemas/divida.schema";
import { createClient } from "@/lib/supabase/server";
import { gerarMesesReferencia } from "@/lib/utils";

const COLUNAS =
  "id, categoria_id, nome, valor_parcela, quantidade_parcelas, dia_vencimento, data_inicio, ativo, created_at";

export interface DividaComStatus extends Divida {
  parcelas_pagas: number;
  parcelas_restantes: number;
  valor_restante: number;
  data_quitacao_projetada: string;
  quitada: boolean;
}

/** Resposta de `POST /api/dividas/[id]/quitacao-antecipada` (spec 023). */
export interface QuitacaoAntecipadaResultado {
  divida: DividaComStatus;
  plano: { quantidade_parcelas_restantes: number; valor_parcela: number } | null;
}

export async function listarDividas(): Promise<Divida[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("dividas")
    .select(COLUNAS)
    .order("nome", { ascending: true });

  if (error) throw error;
  return z.array(DividaSchema).parse(data);
}

async function contarParcelasPagasPorDivida(
  supabase: SupabaseClient
): Promise<Map<string, number>> {
  const { data, error } = await supabase
    .from("transactions")
    .select("divida_id")
    .eq("pago", true)
    .not("divida_id", "is", null);

  if (error) throw error;

  const contagem = new Map<string, number>();
  for (const linha of (data ?? []) as { divida_id: string }[]) {
    contagem.set(linha.divida_id, (contagem.get(linha.divida_id) ?? 0) + 1);
  }
  return contagem;
}

/**
 * Dívidas com os campos derivados de quitação (RF06-RF08, spec 009):
 * "parcelas pagas" é sempre contado a partir de `transactions` confirmadas,
 * nunca uma coluna própria em `dividas` (ADR-003) — evita duas fontes de
 * verdade sobre o mesmo dado.
 */
export async function listarDividasComStatus(): Promise<DividaComStatus[]> {
  const supabase = await createClient();
  const [dividas, parcelasPagasPorDivida] = await Promise.all([
    listarDividas(),
    contarParcelasPagasPorDivida(supabase),
  ]);

  return dividas.map((divida) => {
    const parcelasPagas = parcelasPagasPorDivida.get(divida.id) ?? 0;
    const parcelasRestantes = Math.max(0, divida.quantidade_parcelas - parcelasPagas);
    const mesInicial = divida.data_inicio.slice(0, 7);
    const mesFinal = gerarMesesReferencia(mesInicial, divida.quantidade_parcelas).at(-1)!;

    return {
      ...divida,
      parcelas_pagas: parcelasPagas,
      parcelas_restantes: parcelasRestantes,
      valor_restante: parcelasRestantes * divida.valor_parcela,
      data_quitacao_projetada: mesFinal,
      quitada: parcelasPagas >= divida.quantidade_parcelas,
    };
  });
}
