import { DividaError, atualizarDivida } from "@/lib/actions/dividas";
import { DividaInputSchema } from "@/lib/schemas/divida.schema";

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

  const parsed = DividaInputSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  try {
    const divida = await atualizarDivida(id, parsed.data);
    return Response.json(divida);
  } catch (error) {
    if (error instanceof DividaError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
