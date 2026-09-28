"use client";

import { useQuery } from "@tanstack/react-query";

import { getJson } from "@/lib/http-error";
import type { GastoDiarioResultado } from "@/lib/queries/dia-a-dia";

export const diaADiaKeys = {
  all: ["dashboard", "dia-a-dia"] as const,
};

export function useDiaADia() {
  return useQuery({
    queryKey: diaADiaKeys.all,
    queryFn: () => getJson<GastoDiarioResultado>("/api/dashboard/dia-a-dia"),
    // 409 (sem fonte ativa) é estado de negócio, não falha transitória.
    retry: false,
  });
}
