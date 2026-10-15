"use client";

import { useCallback } from "react";
import { useQueryClient, type QueryClient, type QueryKey } from "@tanstack/react-query";

import { agendarAcao } from "@/lib/acoes-pendentes";

interface AcaoComCache<TResultado> {
  mensagem: string;
  /** Queries tiradas em snapshot antes da mudança otimista e restauradas no Desfazer. */
  chaves: QueryKey[];
  /** Mudança otimista no cache do TanStack Query. */
  aplicar?: (queryClient: QueryClient) => void;
  executar: () => Promise<TResultado>;
  aoConcluir?: (resultado: TResultado) => void;
  mensagemErro?: string;
}

/**
 * Ação desfazível sobre o cache (spec 038, RF24–RF27): snapshot das
 * `chaves`, `aplicar` otimista, restauração no Desfazer e revalidação das
 * chaves se o envio falhar.
 */
export function useAcaoDesfazivel() {
  const queryClient = useQueryClient();

  return useCallback(
    <TResultado>({ chaves, aplicar, ...acao }: AcaoComCache<TResultado>) => {
      let snapshot: [QueryKey, unknown][] = [];

      agendarAcao<TResultado>({
        ...acao,
        aplicar: () => {
          snapshot = chaves.flatMap((chave) => queryClient.getQueriesData({ queryKey: chave }));
          for (const chave of chaves) void queryClient.cancelQueries({ queryKey: chave });
          aplicar?.(queryClient);
        },
        reverter: () => {
          for (const [chave, dados] of snapshot) queryClient.setQueryData(chave, dados);
        },
        aoFalhar: () => {
          for (const chave of chaves) void queryClient.invalidateQueries({ queryKey: chave });
        },
      });
    },
    [queryClient]
  );
}
