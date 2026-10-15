"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { postJson } from "@/lib/http-error";
import type { MaterializarProjecaoInput, MaterializarProjecaoResultado } from "@/lib/schemas/projecao.schema";

export function useGerarProjecao() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: MaterializarProjecaoInput) =>
      postJson<MaterializarProjecaoResultado>("/api/projecao", input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transacoes"] });
      queryClient.invalidateQueries({ queryKey: ["projecao"] });
    },
  });
}
