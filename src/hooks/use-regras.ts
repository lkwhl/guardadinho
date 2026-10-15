"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { getJson, patchJson, postJson } from "@/lib/http-error";
import type { SubtipoCategoria } from "@/lib/schemas/categoria.schema";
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

/** Sufixo `?subtipo=` para o servidor validar a categoria (spec 036, ADR-002). */
function sufixoSubtipo(subtipo?: SubtipoCategoria) {
  return subtipo ? `?subtipo=${subtipo}` : "";
}

export function useCriarRegra(subtipo?: SubtipoCategoria) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: RecurringRuleInput) =>
      postJson<RecurringRule>(`/api/regras${sufixoSubtipo(subtipo)}`, input),
    onSuccess: () => invalidarTudo(queryClient),
  });
}

export function useAtualizarRegra(subtipo?: SubtipoCategoria) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: RecurringRuleInput }) =>
      patchJson<RecurringRule>(`/api/regras/${id}${sufixoSubtipo(subtipo)}`, input),
    onSuccess: () => invalidarTudo(queryClient),
  });
}
