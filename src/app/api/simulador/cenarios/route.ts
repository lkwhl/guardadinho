import { SimuladorError, criarCenario } from "@/lib/actions/simulador";
import { listarCenariosComResumo } from "@/lib/queries/simulador";
import { CenarioNomeInputSchema } from "@/lib/schemas/simulador.schema";

export async function GET() {
  try {
    const cenarios = await listarCenariosComResumo();
    return Response.json(cenarios);
  } catch {
    return Response.json(
      { error: "Não foi possível carregar os cenários. Tente novamente." },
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

  const parsed = CenarioNomeInputSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  try {
    const cenario = await criarCenario(parsed.data.nome);
    return Response.json(cenario, { status: 201 });
  } catch (error) {
    if (error instanceof SimuladorError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
