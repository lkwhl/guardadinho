import { buscarCenarioComAlteracoes } from "@/lib/queries/simulador";
import { calcularProjecaoCenario } from "@/lib/queries/simulador-projecao";
import { HorizonteMesesQuerySchema } from "@/lib/schemas/simulador.schema";

/**
 * Comparação lado a lado de múltiplos cenários salvos (RF09) — ids
 * inexistentes ou de outro usuário (bloqueados por RLS em
 * `buscarCenarioComAlteracoes`) são simplesmente ignorados, sem erro.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const idsParam = searchParams.get("ids") ?? "";
  const ids = idsParam
    .split(",")
    .map((id) => id.trim())
    .filter((id) => id.length > 0);

  if (ids.length === 0) {
    return Response.json({ error: "Informe ao menos um cenário para comparar" }, { status: 400 });
  }

  const parsedMeses = HorizonteMesesQuerySchema.safeParse(searchParams.get("meses") ?? undefined);
  if (!parsedMeses.success) {
    return Response.json({ error: "Horizonte inválido" }, { status: 400 });
  }

  try {
    const cenarios = await Promise.all(
      ids.map((id) => buscarCenarioComAlteracoes(id))
    );

    const resultados = await Promise.all(
      cenarios
        .filter((c): c is NonNullable<typeof c> => c !== null)
        .map(async (c) => {
          const resultado = await calcularProjecaoCenario(c.alteracoes, parsedMeses.data);
          return { cenario: c.cenario, projecao: resultado.projecao };
        })
    );

    return Response.json(resultados);
  } catch {
    return Response.json(
      { error: "Não foi possível calcular a comparação dos cenários. Tente novamente." },
      { status: 503 }
    );
  }
}
