"use client";

import { useQuery } from "@tanstack/react-query";

import { getJson } from "@/lib/http-error";
import type { ResumoDashboard } from "@/lib/queries/dashboard";

// Sob o prefixo "projecao": mutations de transações/dívidas/projeção já
// invalidam ["projecao"], então o dashboard é atualizado junto.
export const dashboardKeys = {
  resumo: ["projecao", "dashboard"] as const,
};

export function useResumoDashboard() {
  return useQuery({
    queryKey: dashboardKeys.resumo,
    queryFn: () => getJson<ResumoDashboard>("/api/dashboard/resumo"),
  });
}
