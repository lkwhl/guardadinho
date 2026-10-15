"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { getJson, patchJson, postJson } from "@/lib/http-error";
import type { DividaComStatus, QuitacaoAntecipadaResultado } from "@/lib/queries/dividas";
import type {
  Divida,
  DividaEdicaoInput,
  DividaInput,
} from "@/lib/schemas/divida.schema";
import type { QuitacaoAntecipadaInput } from "@/lib/schemas/quitacao-antecipada.schema";

export const dividasKeys = {
  all: ["dividas"] as const,
};

export function useDividas() {
  return useQuery({
    queryKey: dividasKeys.all,
    queryFn: () => getJson<DividaComStatus[]>("/api/dividas"),
  });
}

/**
 * Criar/editar uma dívida pode materializar ou atualizar `transactions`
 * automaticamente (spec 013) — invalida também as queries de transações e
 * projeção/dashboard, não só a lista de dívidas.
 */
function invalidarTudo(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: dividasKeys.all });
  queryClient.invalidateQueries({ queryKey: ["transacoes"] });
  queryClient.invalidateQueries({ queryKey: ["projecao"] });
}

export function useCriarDivida() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: DividaInput) => postJson<Divida>("/api/dividas", input),
    onSuccess: () => invalidarTudo(queryClient),
  });
}

export function useAtualizarDivida() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: DividaEdicaoInput }) =>
      patchJson<Divida>(`/api/dividas/${id}`, input),
    onSuccess: () => invalidarTudo(queryClient),
  });
}

/**
 * Quitação antecipada de uma dívida (spec 023) — abate o valor informado e
 * recalcula parcela/quantidade (ou quita totalmente); pode marcar uma
 * transação como paga junto, quando `transacao_id` é informado.
 */
export function useQuitarAntecipadamente() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: QuitacaoAntecipadaInput }) =>
      postJson<QuitacaoAntecipadaResultado>(
        `/api/dividas/${id}/quitacao-antecipada`,
        input
      ),
    onSuccess: () => invalidarTudo(queryClient),
  });
}
