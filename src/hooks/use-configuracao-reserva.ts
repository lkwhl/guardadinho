"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { getJson, patchJson } from "@/lib/http-error";
import type {
  ConfiguracaoReserva,
  ConfiguracaoReservaInput,
} from "@/lib/schemas/configuracao-reserva.schema";

export const configuracaoReservaKeys = {
  all: ["configuracao-reserva"] as const,
};

export function useConfiguracaoReserva() {
  return useQuery({
    queryKey: configuracaoReservaKeys.all,
    queryFn: () => getJson<ConfiguracaoReserva>("/api/configuracao-reserva"),
  });
}

export function useAtualizarConfiguracaoReserva() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: ConfiguracaoReservaInput) =>
      patchJson<ConfiguracaoReserva>("/api/configuracao-reserva", input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: configuracaoReservaKeys.all });
      queryClient.invalidateQueries({ queryKey: ["dashboard", "fluxo-caixa"] });
    },
  });
}
