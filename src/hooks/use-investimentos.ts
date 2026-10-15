"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { deleteJson, getJson, patchJson, postJson } from "@/lib/http-error";
import type { ResumoInvestimentos } from "@/lib/queries/investimentos";
import type {
  ConfiguracaoInvestimentos,
  ConfiguracaoInvestimentosInput,
  Resgate,
  ResgateInput,
} from "@/lib/schemas/investimento.schema";

// Sob o prefixo "projecao": mutations de transações/regras/dívidas já
// invalidam ["projecao"], então Investimentos é atualizado junto (aportes,
// essenciais, receitas dos ciclos).
export const investimentosKeys = {
  resumo: ["projecao", "investimentos"] as const,
};

export function useResumoInvestimentos() {
  return useQuery({
    queryKey: investimentosKeys.resumo,
    queryFn: () => getJson<ResumoInvestimentos>("/api/investimentos"),
  });
}

export function useSalvarConfiguracaoInvestimentos() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: ConfiguracaoInvestimentosInput) =>
      patchJson<ConfiguracaoInvestimentos>("/api/investimentos/configuracao", input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: investimentosKeys.resumo }),
  });
}

export function useCriarResgate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: ResgateInput) => postJson<Resgate>("/api/investimentos/resgates", input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: investimentosKeys.resumo }),
  });
}

export function useExcluirResgate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteJson<{ ok: true }>(`/api/investimentos/resgates/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: investimentosKeys.resumo }),
  });
}
