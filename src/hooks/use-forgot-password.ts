"use client";

import { useMutation } from "@tanstack/react-query";

import { postJson, retryOnNetworkFailure } from "@/lib/http-error";
import type { ForgotPasswordInput } from "@/lib/schemas/auth.schema";

export function useForgotPassword() {
  return useMutation({
    mutationFn: (input: ForgotPasswordInput) =>
      postJson<{ ok: true }>("/api/auth/forgot-password", input),
    retry: retryOnNetworkFailure,
  });
}
