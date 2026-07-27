import { DividaError, quitarAntecipadamente } from "@/lib/actions/dividas";
import { listarDividasComStatus } from "@/lib/queries/dividas";
import { QuitacaoAntecipadaInputSchema } from "@/lib/schemas/quitacao-antecipada.schema";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  const parsed = QuitacaoAntecipadaInputSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  try {
    await quitarAntecipadamente(id, parsed.data);

    const dividas = await listarDividasComStatus();
    const divida = dividas.find((d) => d.id === id);

    if (!divida) {
      return Response.json({ error: "Dívida não encontrada" }, { status: 404 });
    }

    const plano = divida.quitada
      ? null
      : {
          quantidade_parcelas_restantes: divida.parcelas_restantes,
          valor_parcela: divida.valor_parcela,
        };

    return Response.json({ divida, plano });
  } catch (error) {
    if (error instanceof DividaError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
