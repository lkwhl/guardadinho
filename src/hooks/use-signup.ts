"use client";

import { useMutation } from "@tanstack/react-query";

import { postJson, retryOnNetworkFailure } from "@/lib/http-error";
import type { SignupInput } from "@/lib/schemas/auth.schema";

export function useSignup() {
  return useMutation({
    mutationFn: (input: SignupInput) =>
      postJson<{ ok: true }>("/api/auth/signup", input),
    retry: retryOnNetworkFailure,
  });
}
