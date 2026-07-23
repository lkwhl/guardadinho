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

/**
 * Criar/editar uma regra pode materializar ou atualizar `transactions`
 * automaticamente (spec 013) — invalida também as queries de transações e
 * projeção/dashboard, não só a lista de regras.
 */
function invalidarTudo(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: regrasKeys.all });
  queryClient.invalidateQueries({ queryKey: ["transacoes"] });
  queryClient.invalidateQueries({ queryKey: ["projecao"] });
}

export function useCriarRegra() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: RecurringRuleInput) =>
      postJson<RecurringRule>("/api/regras", input),
    onSuccess: () => invalidarTudo(queryClient),
  });
}

export function useAtualizarRegra() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: RecurringRuleInput }) =>
      patchJson<RecurringRule>(`/api/regras/${id}`, input),
    onSuccess: () => invalidarTudo(queryClient),
  });
}
