import { DividaError, atualizarDivida } from "@/lib/actions/dividas";
import { DividaEdicaoInputSchema } from "@/lib/schemas/divida.schema";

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

  const parsed = DividaEdicaoInputSchema.safeParse(body);
  if (!parsed.success) {
    // 422 com a mensagem do zod (RF17, spec 032) — ex.: pagas > total.
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Dados inválidos" },
      { status: 422 }
    );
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
