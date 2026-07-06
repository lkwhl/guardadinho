"use client";

import { useMutation } from "@tanstack/react-query";

import { HttpError, postJson } from "@/lib/http-error";
import type { LoginInput } from "@/lib/schemas/auth.schema";

const MAX_NETWORK_RETRIES = 5;

export function useLogin() {
  return useMutation({
    mutationFn: (input: LoginInput) =>
      postJson<{ ok: true }>("/api/auth/login", input),
    // RF07/RNF05 — só tenta de novo em falha de rede/conexão (sem status
    // ou 5xx). Credencial inválida (401) e validação (400) não repetem.
    retry: (failureCount, error) => {
      const status = error instanceof HttpError ? error.status : undefined;
      if (status !== undefined && status < 500) return false;
      return failureCount < MAX_NETWORK_RETRIES;
    },
  });
}
