"use client";

import { useMutation } from "@tanstack/react-query";

import { postJson } from "@/lib/http-error";
import type {
  SimularCompraInput,
  SimularCompraResultado,
} from "@/lib/schemas/compra.schema";

export function useSimularCompra() {
  return useMutation({
    mutationFn: (input: SimularCompraInput) =>
      postJson<SimularCompraResultado>("/api/compras/simular", input),
  });
}
