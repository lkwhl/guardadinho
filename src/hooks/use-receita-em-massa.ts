"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { getJson, patchJson } from "@/lib/http-error";
import type {
  ReceitaEmMassaInput,
  ReceitaEmMassaPreview,
  ReceitaEmMassaResultado,
} from "@/lib/schemas/receita-em-massa.schema";

export function usePreviewReceitaEmMassa(
  fonteSelecionada: string | null,
  mesInicio: string,
  mesFim: string,
  habilitado: boolean
) {
  const chaveFonte = fonteSelecionada ?? "cenario";

  return useQuery({
    queryKey: ["receita-em-massa", "preview", chaveFonte, mesInicio, mesFim],
    queryFn: () =>
      getJson<ReceitaEmMassaPreview>(
        `/api/transacoes/receita-em-massa/preview?income_source_id=${chaveFonte}&mes_inicio=${mesInicio}&mes_fim=${mesFim}`
      ),
    enabled: habilitado,
  });
}

export function useEditarReceitaEmMassa() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: ReceitaEmMassaInput) =>
      patchJson<ReceitaEmMassaResultado>("/api/transacoes/receita-em-massa", input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transacoes"] });
      queryClient.invalidateQueries({ queryKey: ["projecao"] });
    },
  });
}
