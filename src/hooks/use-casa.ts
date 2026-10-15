"use client";

import { useQuery } from "@tanstack/react-query";

import { getJson } from "@/lib/http-error";
import type { ResumoCasa } from "@/lib/queries/casa";

// Sob o prefixo "projecao": mutations de transações/regras/dívidas já
// invalidam ["projecao"], então a Casa é atualizada junto.
export const casaKeys = {
  porMes: (mes: string) => ["projecao", "casa", mes] as const,
};

export function useResumoCasa(mes: string) {
  return useQuery({
    queryKey: casaKeys.porMes(mes),
    queryFn: () => getJson<ResumoCasa>(`/api/casa?mes=${mes}`),
  });
}
