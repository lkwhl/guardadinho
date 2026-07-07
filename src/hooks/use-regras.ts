"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { getJson, patchJson, postJson } from "@/lib/http-error";
import type { RecurringRule, RecurringRuleInput } from "@/lib/schemas/regra.schema";

export const regrasKeys = {
  all: ["regras"] as const,
};

export function useRegras() {
  return useQuery({
    queryKey: regrasKeys.all,
    queryFn: () => getJson<RecurringRule[]>("/api/regras"),
  });
}

export function useCriarRegra() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: RecurringRuleInput) =>
      postJson<RecurringRule>("/api/regras", input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: regrasKeys.all });
    },
  });
}

export function useAtualizarRegra() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: RecurringRuleInput }) =>
      patchJson<RecurringRule>(`/api/regras/${id}`, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: regrasKeys.all });
    },
  });
}
