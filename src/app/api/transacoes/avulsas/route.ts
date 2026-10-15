import { TransacaoError, criarAvulsa } from "@/lib/actions/transacoes";
import { lerSubtipoDespesa } from "@/lib/schemas/categoria.schema";
import { AvulsaInputSchema } from "@/lib/schemas/transacao.schema";

/** Cria uma despesa avulsa (spec 036, RF09; aporte avulso da spec 037). */
export async function POST(request: Request) {
  const subtipo = lerSubtipoDespesa(request.url);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  const parsed = AvulsaInputSchema.safeParse(body);
  if (!parsed.success || subtipo === null) {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  try {
    const transacao = await criarAvulsa(parsed.data, subtipo);
    return Response.json(transacao, { status: 201 });
  } catch (error) {
    if (error instanceof TransacaoError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
