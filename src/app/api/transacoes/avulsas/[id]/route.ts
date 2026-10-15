import { TransacaoError, atualizarAvulsa, excluirAvulsa } from "@/lib/actions/transacoes";
import { lerSubtipoDespesa } from "@/lib/schemas/categoria.schema";
import { AvulsaEdicaoInputSchema } from "@/lib/schemas/transacao.schema";

function respostaDeErro(error: unknown) {
  if (error instanceof TransacaoError) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  return Response.json({ error: "Erro inesperado" }, { status: 500 });
}

/** Edita uma despesa avulsa a pagar (spec 036, RF12/RF13). */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const subtipo = lerSubtipoDespesa(request.url);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  const parsed = AvulsaEdicaoInputSchema.safeParse(body);
  if (!parsed.success || subtipo === null) {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  try {
    const transacao = await atualizarAvulsa(id, parsed.data, subtipo);
    return Response.json(transacao);
  } catch (error) {
    return respostaDeErro(error);
  }
}

/** Exclui uma despesa avulsa a pagar (spec 036, RF12/RF13). */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    await excluirAvulsa(id);
    return Response.json({ ok: true });
  } catch (error) {
    return respostaDeErro(error);
  }
}
