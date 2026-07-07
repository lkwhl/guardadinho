"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { getJson, postJson } from "@/lib/http-error";
import type { ResumoMensal } from "@/lib/queries/projecao";
import type { MaterializarProjecaoInput, MaterializarProjecaoResultado } from "@/lib/schemas/projecao.schema";

export const projecaoKeys = {
  resumo: (mesInicial: string, meses: number) =>
    ["projecao", "resumo", mesInicial, meses] as const,
};

export function useResumoMensal(mesInicial: string, meses: number) {
  return useQuery({
    queryKey: projecaoKeys.resumo(mesInicial, meses),
    queryFn: () =>
      getJson<ResumoMensal>(`/api/projecao?mes_inicial=${mesInicial}&meses=${meses}`),
  });
}

export function useGerarProjecao() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: MaterializarProjecaoInput) =>
      postJson<MaterializarProjecaoResultado>("/api/projecao", input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transacoes"] });
      queryClient.invalidateQueries({ queryKey: ["projecao"] });
    },
  });
}
