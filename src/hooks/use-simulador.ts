"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { deleteJson, getJson, patchJson, postJson } from "@/lib/http-error";
import type { ProjecaoMesCenario } from "@/lib/queries/simulador-projecao";
import type {
  Alteracao,
  AlteracaoInput,
  Cenario,
  CenarioAtualizarInput,
  CenarioNomeInput,
  CenarioResumo,
} from "@/lib/schemas/simulador.schema";

export interface CenarioDetalhe {
  cenario: Cenario;
  alteracoes: Alteracao[];
  projecao: ProjecaoMesCenario[];
  avisos: string[];
}

export interface ComparacaoCenario {
  cenario: Cenario;
  projecao: ProjecaoMesCenario[];
}

export interface ProjecaoPreview {
  projecao: ProjecaoMesCenario[];
  avisos: string[];
}

export const simuladorKeys = {
  all: ["simulador"] as const,
  cenarios: ["simulador", "cenarios"] as const,
  cenario: (id: string, meses: number) => ["simulador", "cenarios", id, meses] as const,
  comparacao: (ids: string[], meses: number) =>
    ["simulador", "comparacao", ids.join(","), meses] as const,
};

export function useCenarios() {
  return useQuery({
    queryKey: simuladorKeys.cenarios,
    queryFn: () => getJson<CenarioResumo[]>("/api/simulador/cenarios"),
  });
}

export function useCenario(id: string, meses: number) {
  return useQuery({
    queryKey: simuladorKeys.cenario(id, meses),
    queryFn: () => getJson<CenarioDetalhe>(`/api/simulador/cenarios/${id}?meses=${meses}`),
    enabled: !!id,
  });
}

/**
 * Prévia ao vivo da projeção (RF06), recalculada a cada alteração
 * adicionada/removida na página de detalhe — não depende de o cenário ter
 * sido salvo. A chave inclui o conteúdo serializado das alterações (não só
 * a quantidade) para refletir edições de valor/mês, não só de item.
 */
export function useProjecaoPreview(
  alteracoes: AlteracaoInput[],
  meses: number,
  enabled = true
) {
  const alteracoesSerializadas = JSON.stringify(alteracoes);

  return useQuery({
    queryKey: ["simulador", "preview", alteracoesSerializadas, meses],
    queryFn: () =>
      postJson<ProjecaoPreview>("/api/simulador/projecao", { alteracoes, meses }),
    enabled,
    // Mantém o gráfico anterior visível enquanto a nova prévia carrega, em
    // vez de piscar para o estado vazio a cada alteração adicionada/removida.
    placeholderData: keepPreviousData,
  });
}

export function useComparacaoCenarios(ids: string[], meses: number) {
  return useQuery({
    queryKey: simuladorKeys.comparacao(ids, meses),
    queryFn: () =>
      getJson<ComparacaoCenario[]>(
        `/api/simulador/comparacao?ids=${ids.join(",")}&meses=${meses}`
      ),
    enabled: ids.length > 0,
  });
}

export function useCriarCenario() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CenarioNomeInput) => postJson<Cenario>("/api/simulador/cenarios", input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: simuladorKeys.cenarios }),
  });
}

export function useAtualizarCenario() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: CenarioAtualizarInput }) =>
      patchJson<CenarioDetalhe>(`/api/simulador/cenarios/${id}`, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: simuladorKeys.all }),
  });
}

export function useExcluirCenario() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteJson<{ ok: true }>(`/api/simulador/cenarios/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: simuladorKeys.cenarios }),
  });
}
