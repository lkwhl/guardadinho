import { DividaError, criarDivida } from "@/lib/actions/dividas";
import { listarDividasComStatus } from "@/lib/queries/dividas";
import { DividaInputSchema } from "@/lib/schemas/divida.schema";

export async function GET() {
  try {
    const dividas = await listarDividasComStatus();
    return Response.json(dividas);
  } catch {
    return Response.json(
      { error: "Não foi possível carregar as dívidas. Tente novamente." },
      { status: 503 }
    );
  }
}

export async function POST(request: Request) {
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
    const divida = await criarDivida(parsed.data);
    return Response.json(divida, { status: 201 });
  } catch (error) {
    if (error instanceof DividaError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
