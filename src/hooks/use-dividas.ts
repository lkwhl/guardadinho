"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { getJson, patchJson, postJson } from "@/lib/http-error";
import type { DividaComStatus } from "@/lib/queries/dividas";
import type { Divida, DividaInput } from "@/lib/schemas/divida.schema";

export const dividasKeys = {
  all: ["dividas"] as const,
};

export function useDividas() {
  return useQuery({
    queryKey: dividasKeys.all,
    queryFn: () => getJson<DividaComStatus[]>("/api/dividas"),
  });
}

export function useCriarDivida() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: DividaInput) => postJson<Divida>("/api/dividas", input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: dividasKeys.all });
    },
  });
}

export function useAtualizarDivida() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: DividaInput }) =>
      patchJson<Divida>(`/api/dividas/${id}`, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: dividasKeys.all });
    },
  });
}
