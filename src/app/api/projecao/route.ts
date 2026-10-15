import { ProjecaoError, materializarProjecao } from "@/lib/actions/materializar-projecao";
import { MaterializarProjecaoInputSchema } from "@/lib/schemas/projecao.schema";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  const parsed = MaterializarProjecaoInputSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  try {
    const resultado = await materializarProjecao(parsed.data);
    return Response.json(resultado, { status: 201 });
  } catch (error) {
    if (error instanceof ProjecaoError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
