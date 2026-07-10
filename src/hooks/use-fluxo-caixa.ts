"use client";

import { useQuery } from "@tanstack/react-query";

import { getJson } from "@/lib/http-error";
import type {
  ComprometidoLivreMes,
  FluxoCaixaDia,
  ReservaResultado,
} from "@/lib/queries/projecao";

export interface FluxoCaixaResultado {
  comprometido_livre_por_mes: ComprometidoLivreMes[];
  reserva: ReservaResultado;
  fluxo_diario: FluxoCaixaDia[];
}

export const fluxoCaixaKeys = {
  all: (dias: number) => ["dashboard", "fluxo-caixa", dias] as const,
};

export function useFluxoCaixa(dias: number) {
  return useQuery({
    queryKey: fluxoCaixaKeys.all(dias),
    queryFn: () => getJson<FluxoCaixaResultado>(`/api/dashboard/fluxo-caixa?dias=${dias}`),
  });
}
