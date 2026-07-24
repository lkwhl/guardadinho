"use client";

import { useMutation } from "@tanstack/react-query";

import { postJson, retryOnNetworkFailure } from "@/lib/http-error";
import type { ResetPasswordInput } from "@/lib/schemas/auth.schema";

export function useResetPassword() {
  return useMutation({
    mutationFn: (input: ResetPasswordInput) =>
      postJson<{ ok: true }>("/api/auth/reset-password", input),
    retry: retryOnNetworkFailure,
  });
}
