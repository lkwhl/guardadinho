"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { deleteJson, getJson, patchJson } from "@/lib/http-error";
import type { TransacaoComDetalhamento } from "@/lib/queries/transacoes";
import type { Transacao } from "@/lib/schemas/transacao.schema";

export const transacoesKeys = {
  all: ["transacoes"] as const,
  porMes: (mes: string) => ["transacoes", mes] as const,
  projecoes: ["transacoes", "projecoes"] as const,
};

export function useTransacoesPorMes(mes: string) {
  return useQuery({
    queryKey: transacoesKeys.porMes(mes),
    queryFn: () => getJson<TransacaoComDetalhamento[]>(`/api/transacoes?mes=${mes}`),
  });
}

function invalidarTudo(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: transacoesKeys.all });
  queryClient.invalidateQueries({ queryKey: ["projecao"] });
}

export function useMarcarComoPaga() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      valor,
      valorLiquido,
    }: {
      id: string;
      valor?: number;
      valorLiquido?: number;
    }) =>
      patchJson<TransacaoComDetalhamento>(`/api/transacoes/${id}`, {
        valor,
        valor_liquido: valorLiquido,
      }),
    onSuccess: () => invalidarTudo(queryClient),
  });
}

export function useExcluirTransacao() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteJson<{ ok: true }>(`/api/transacoes/${id}`),
    onSuccess: () => invalidarTudo(queryClient),
  });
}

export function useProjecoesElegiveis(habilitado: boolean) {
  return useQuery({
    queryKey: transacoesKeys.projecoes,
    queryFn: () => getJson<Transacao[]>("/api/transacoes/projecoes"),
    enabled: habilitado,
  });
}

export function useExcluirProjecoesEmMassa() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (ids: string[]) =>
      deleteJson<{ excluidas: number }>("/api/transacoes/projecoes", { ids }),
    onSuccess: () => invalidarTudo(queryClient),
  });
}
