"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { postJson } from "@/lib/http-error";

export function useLogout() {
  return useMutation({
    mutationFn: () => postJson<{ ok: true }>("/api/auth/logout"),
  });
}

/**
 * Ação "Sair" do menu (desktop e folha "Mais" do mobile): encerra a sessão e
 * volta para o login, com toast em caso de falha.
 */
export function useSair() {
  const router = useRouter();
  const logout = useLogout();

  function sair() {
    logout.mutate(undefined, {
      onSuccess: () => {
        router.push("/login");
        router.refresh();
      },
      onError: () => {
        toast.error("Não foi possível encerrar a sessão. Tente novamente.");
      },
    });
  }

  return { sair, saindo: logout.isPending };
}
