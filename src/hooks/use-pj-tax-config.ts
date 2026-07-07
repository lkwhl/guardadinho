"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { deleteJson, getJson, patchJson, postJson } from "@/lib/http-error";
import type { PjTaxConfig, PjTaxConfigInput } from "@/lib/schemas/pj-tax-config.schema";

export const pjTaxConfigKeys = {
  all: ["pj-tax-config"] as const,
};

interface VigenciasTributarias {
  atual: PjTaxConfig | null;
  historico: PjTaxConfig[];
}

export function usePjTaxConfig() {
  return useQuery({
    queryKey: pjTaxConfigKeys.all,
    queryFn: () => getJson<VigenciasTributarias>("/api/configuracao-tributaria"),
  });
}

export function useCriarVigenciaTributaria() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: PjTaxConfigInput) =>
      postJson<PjTaxConfig>("/api/configuracao-tributaria", input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: pjTaxConfigKeys.all });
    },
  });
}

export function useAtualizarVigenciaAtual() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: PjTaxConfigInput) =>
      patchJson<PjTaxConfig>("/api/configuracao-tributaria", input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: pjTaxConfigKeys.all });
    },
  });
}

export function useExcluirVigenciaAtual() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () =>
      deleteJson<{ atual: PjTaxConfig | null }>("/api/configuracao-tributaria"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: pjTaxConfigKeys.all });
    },
  });
}
