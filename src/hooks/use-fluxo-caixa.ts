"use client";

import { useQuery } from "@tanstack/react-query";

import { getJson } from "@/lib/http-error";
import type { ComprometidoLivreMes, ReservaResultado } from "@/lib/queries/projecao";

export interface FluxoCaixaResultado {
  comprometido_livre_por_mes: ComprometidoLivreMes[];
  reserva: ReservaResultado;
}

export const fluxoCaixaKeys = {
  all: ["dashboard", "fluxo-caixa"] as const,
};

export function useFluxoCaixa() {
  return useQuery({
    queryKey: fluxoCaixaKeys.all,
    queryFn: () => getJson<FluxoCaixaResultado>("/api/dashboard/fluxo-caixa"),
  });
}
