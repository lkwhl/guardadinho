import {
  TransacaoError,
  excluirTransacaoGerada,
  marcarComoPaga,
} from "@/lib/actions/transacoes";
import { MarcarComoPagaInputSchema } from "@/lib/schemas/transacao.schema";

export async function PATCH(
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

  const parsed = MarcarComoPagaInputSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  try {
    const transacao = await marcarComoPaga(id, parsed.data.valor, parsed.data.valor_liquido);
    return Response.json(transacao);
  } catch (error) {
    if (error instanceof TransacaoError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "Erro inesperado" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    await excluirTransacaoGerada(id);
    return Response.json({ ok: true });
  } catch (error) {
    if (error instanceof TransacaoError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
