"use client";

import { useMutation } from "@tanstack/react-query";

import { postJson } from "@/lib/http-error";

export function useLogout() {
  return useMutation({
    mutationFn: () => postJson<{ ok: true }>("/api/auth/logout"),
  });
}
