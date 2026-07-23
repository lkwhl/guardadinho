import {
  TransacaoError,
  excluirProjecoesEmMassa,
} from "@/lib/actions/transacoes";
import { listarProjecoesElegiveis } from "@/lib/queries/transacoes";
import { ExcluirProjecoesInputSchema } from "@/lib/schemas/transacao.schema";

export async function GET() {
  try {
    const projecoes = await listarProjecoesElegiveis();
    return Response.json(projecoes);
  } catch {
    return Response.json(
      { error: "Não foi possível carregar as projeções. Tente novamente." },
      { status: 503 }
    );
  }
}

export async function DELETE(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  const parsed = ExcluirProjecoesInputSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  try {
    const excluidas = await excluirProjecoesEmMassa(parsed.data.ids);
    return Response.json({ excluidas });
  } catch (error) {
    if (error instanceof TransacaoError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
