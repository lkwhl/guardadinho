import { FonteRendaError, atualizarFonteRenda } from "@/lib/actions/fontes-renda";
import { IncomeSourceInputSchema } from "@/lib/schemas/fonte-renda.schema";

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

  const parsed = IncomeSourceInputSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  try {
    const fonte = await atualizarFonteRenda(id, parsed.data);
    return Response.json(fonte);
  } catch (error) {
    if (error instanceof FonteRendaError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
