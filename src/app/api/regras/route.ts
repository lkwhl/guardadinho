import { RegraError, criarRegra } from "@/lib/actions/regras";
import { listarRegras } from "@/lib/queries/regras";
import { lerSubtipoDespesa } from "@/lib/schemas/categoria.schema";
import { RecurringRuleInputSchema } from "@/lib/schemas/regra.schema";

export async function GET() {
  try {
    const regras = await listarRegras();
    return Response.json(regras);
  } catch {
    return Response.json(
      { error: "Não foi possível carregar as regras recorrentes. Tente novamente." },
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

  const parsed = RecurringRuleInputSchema.safeParse(body);
  const subtipo = lerSubtipoDespesa(request.url);
  if (!parsed.success || subtipo === null) {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  try {
    const regra = await criarRegra(parsed.data, subtipo);
    return Response.json(regra, { status: 201 });
  } catch (error) {
    if (error instanceof RegraError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
