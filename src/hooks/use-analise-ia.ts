"use client";

import { useMutation } from "@tanstack/react-query";

import { postJson } from "@/lib/http-error";
import type { AnaliseIAInput } from "@/lib/schemas/projecao.schema";

interface AnaliseIAResultado {
  texto: string;
}

export function useAnaliseIA() {
  return useMutation({
    mutationFn: (input: AnaliseIAInput) =>
      postJson<AnaliseIAResultado>("/api/dashboard/analise", input),
  });
}
