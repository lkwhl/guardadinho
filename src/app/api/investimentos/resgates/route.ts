import { InvestimentoError, criarResgate } from "@/lib/actions/investimentos";
import { ResgateInputSchema } from "@/lib/schemas/investimento.schema";

/** Registra um resgate (spec 037, RF08/RF09). */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  const parsed = ResgateInputSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  try {
    const resgate = await criarResgate(parsed.data);
    return Response.json(resgate, { status: 201 });
  } catch (error) {
    if (error instanceof InvestimentoError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
