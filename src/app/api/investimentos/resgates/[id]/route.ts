import { InvestimentoError, excluirResgate } from "@/lib/actions/investimentos";

/** Exclui um resgate (spec 037, RF10). */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    await excluirResgate(id);
    return Response.json({ ok: true });
  } catch (error) {
    if (error instanceof InvestimentoError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
