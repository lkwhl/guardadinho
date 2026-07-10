import { simularCompra } from "@/lib/actions/simular-compra";
import { SimularCompraInputSchema } from "@/lib/schemas/compra.schema";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  const parsed = SimularCompraInputSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  try {
    const resultado = await simularCompra(parsed.data);
    return Response.json(resultado);
  } catch {
    return Response.json(
      { error: "Não foi possível simular a compra. Tente novamente." },
      { status: 503 }
    );
  }
}
