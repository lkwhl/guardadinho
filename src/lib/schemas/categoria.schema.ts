import { z } from "zod";

export const CategoriaInputSchema = z.object({
  nome: z.string().trim().min(1, "Informe o nome da categoria"),
  tipo: z.enum(["receita", "despesa"], "Selecione o tipo da categoria"),
});

export type CategoriaInput = z.infer<typeof CategoriaInputSchema>;

export const CategoriaSchema = CategoriaInputSchema.extend({
  id: z.string(),
  created_at: z.string(),
});

export type Categoria = z.infer<typeof CategoriaSchema>;
