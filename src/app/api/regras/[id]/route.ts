import { RegraError, atualizarRegra } from "@/lib/actions/regras";
import { lerSubtipoDespesa } from "@/lib/schemas/categoria.schema";
import { RecurringRuleInputSchema } from "@/lib/schemas/regra.schema";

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

  const parsed = RecurringRuleInputSchema.safeParse(body);
  const subtipo = lerSubtipoDespesa(request.url);
  if (!parsed.success || subtipo === null) {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  try {
    const regra = await atualizarRegra(id, parsed.data, subtipo);
    return Response.json(regra);
  } catch (error) {
    if (error instanceof RegraError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
