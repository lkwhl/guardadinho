import { z } from "zod";

import { calcularProjecaoCenario } from "@/lib/queries/simulador-projecao";
import { AlteracaoInputSchema, HorizonteMesesQuerySchema } from "@/lib/schemas/simulador.schema";

const ProjecaoPreviewInputSchema = z.object({
  alteracoes: z.array(AlteracaoInputSchema),
  meses: HorizonteMesesQuerySchema,
});

/**
 * Prévia ao vivo da projeção (RF06), a partir de uma lista de alterações
 * ainda não salvas — não depende de um cenário persistido. Usado pela
 * página de detalhe para refletir instantaneamente cada alteração
 * adicionada/removida, sem exigir "Salvar cenário" antes.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  const parsed = ProjecaoPreviewInputSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  try {
    const resultado = await calcularProjecaoCenario(parsed.data.alteracoes, parsed.data.meses);
    return Response.json({ projecao: resultado.projecao, avisos: resultado.avisos });
  } catch {
    return Response.json(
      { error: "Não foi possível calcular a projeção. Tente novamente." },
      { status: 503 }
    );
  }
}
