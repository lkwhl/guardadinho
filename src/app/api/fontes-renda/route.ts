import { FonteRendaError, criarFonteRenda } from "@/lib/actions/fontes-renda";
import { listarFontesRenda } from "@/lib/queries/fontes-renda";
import { IncomeSourceInputSchema } from "@/lib/schemas/fonte-renda.schema";

export async function GET() {
  try {
    const fontes = await listarFontesRenda();
    return Response.json(fontes);
  } catch {
    return Response.json(
      { error: "Não foi possível carregar as fontes de renda. Tente novamente." },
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

  const parsed = IncomeSourceInputSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  try {
    const fonte = await criarFonteRenda(parsed.data);
    return Response.json(fonte, { status: 201 });
  } catch (error) {
    if (error instanceof FonteRendaError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
