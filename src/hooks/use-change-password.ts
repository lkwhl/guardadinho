"use client";

import { useMutation } from "@tanstack/react-query";

import { postJson, retryOnNetworkFailure } from "@/lib/http-error";
import type { ChangePasswordInput } from "@/lib/schemas/auth.schema";

export function useChangePassword() {
  return useMutation({
    mutationFn: (input: ChangePasswordInput) =>
      postJson<{ ok: true }>("/api/auth/change-password", input),
    retry: retryOnNetworkFailure,
  });
}
