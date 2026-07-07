"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { deleteJson, getJson, patchJson, postJson } from "@/lib/http-error";
import type { Categoria, CategoriaInput } from "@/lib/schemas/categoria.schema";

export const categoriasKeys = {
  all: ["categorias"] as const,
};

export function useCategorias() {
  return useQuery({
    queryKey: categoriasKeys.all,
    queryFn: () => getJson<Categoria[]>("/api/categorias"),
  });
}

export function useCriarCategoria() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CategoriaInput) =>
      postJson<Categoria>("/api/categorias", input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: categoriasKeys.all });
    },
  });
}

export function useAtualizarCategoria() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: CategoriaInput }) =>
      patchJson<Categoria>(`/api/categorias/${id}`, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: categoriasKeys.all });
    },
  });
}

export function useExcluirCategoria() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      deleteJson<{ ok: true }>(`/api/categorias/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: categoriasKeys.all });
    },
  });
}
