"use client";

import { useMutation } from "@tanstack/react-query";

import { postJson, retryOnNetworkFailure } from "@/lib/http-error";
import type { LoginInput } from "@/lib/schemas/auth.schema";

export function useLogin() {
  return useMutation({
    mutationFn: (input: LoginInput) =>
      postJson<{ ok: true }>("/api/auth/login", input),
    retry: retryOnNetworkFailure,
  });
}
