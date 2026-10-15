import { z } from "zod";

/**
 * Subtipos fixos por tipo de categoria (spec 032, ADR-002; "impostos" da
 * spec 034; "investimento" da spec 037) — lista única
 * reaproveitada pelo zod e pela UI. Espelha o CHECK `categories_subtipo_check`
 * no Supabase: ao mudar esta lista, atualize também o CHECK.
 */
export const SUBTIPOS_POR_TIPO = {
  despesa: [
    "casa",
    "divida",
    "saude",
    "alimentacao",
    "transporte",
    "lazer",
    "assinaturas",
    "educacao",
    "impostos",
    "investimento",
    "outros",
  ],
  receita: ["pagamento", "extra", "rendimentos", "outros"],
} as const;

export type TipoCategoria = keyof typeof SUBTIPOS_POR_TIPO;
export type SubtipoCategoria = (typeof SUBTIPOS_POR_TIPO)[TipoCategoria][number];

export const SUBTIPO_LABEL: Record<SubtipoCategoria, string> = {
  casa: "Casa",
  divida: "Dívida",
  saude: "Saúde",
  alimentacao: "Alimentação",
  transporte: "Transporte",
  lazer: "Lazer",
  assinaturas: "Assinaturas",
  educacao: "Educação",
  impostos: "Impostos",
  investimento: "Investimento",
  pagamento: "Pagamento",
  extra: "Extra",
  rendimentos: "Rendimentos",
  outros: "Outros",
};

const TODOS_SUBTIPOS = [
  ...new Set([...SUBTIPOS_POR_TIPO.despesa, ...SUBTIPOS_POR_TIPO.receita]),
] as [SubtipoCategoria, ...SubtipoCategoria[]];

export function subtipoPertenceAoTipo(tipo: TipoCategoria, subtipo: string): boolean {
  return (SUBTIPOS_POR_TIPO[tipo] as readonly string[]).includes(subtipo);
}

/**
 * Lê o parâmetro `?subtipo=` que telas restritas (Casa, Investimentos)
 * enviam para o servidor validar a categoria (spec 036, ADR-002).
 * `undefined` = sem restrição; `null` = valor inválido.
 */
export function lerSubtipoDespesa(url: string): SubtipoCategoria | undefined | null {
  const subtipo = new URL(url).searchParams.get("subtipo");
  if (subtipo === null) return undefined;
  return subtipoPertenceAoTipo("despesa", subtipo) ? (subtipo as SubtipoCategoria) : null;
}

export const CategoriaInputSchema = z
  .object({
    nome: z.string().trim().min(1, "Informe o nome da categoria"),
    tipo: z.enum(["receita", "despesa"], "Selecione o tipo da categoria"),
    subtipo: z.enum(TODOS_SUBTIPOS, "Selecione o subtipo da categoria"),
  })
  .refine((data) => subtipoPertenceAoTipo(data.tipo, data.subtipo), {
    message: "Subtipo inválido para o tipo selecionado",
    path: ["subtipo"],
  });

export type CategoriaInput = z.infer<typeof CategoriaInputSchema>;

export const CategoriaSchema = z.object({
  id: z.string(),
  nome: z.string(),
  tipo: z.enum(["receita", "despesa"]),
  subtipo: z.enum(TODOS_SUBTIPOS),
  created_at: z.string(),
});

export type Categoria = z.infer<typeof CategoriaSchema>;
