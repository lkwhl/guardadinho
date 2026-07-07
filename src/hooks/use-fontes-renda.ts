"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { getJson, patchJson, postJson } from "@/lib/http-error";
import type { IncomeSource, IncomeSourceInput } from "@/lib/schemas/fonte-renda.schema";

export const fontesRendaKeys = {
  all: ["fontes-renda"] as const,
};

export function useFontesRenda() {
  return useQuery({
    queryKey: fontesRendaKeys.all,
    queryFn: () => getJson<IncomeSource[]>("/api/fontes-renda"),
  });
}

export function useCriarFonteRenda() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: IncomeSourceInput) =>
      postJson<IncomeSource>("/api/fontes-renda", input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: fontesRendaKeys.all });
    },
  });
}

export function useAtualizarFonteRenda() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: IncomeSourceInput }) =>
      patchJson<IncomeSource>(`/api/fontes-renda/${id}`, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: fontesRendaKeys.all });
    },
  });
}
