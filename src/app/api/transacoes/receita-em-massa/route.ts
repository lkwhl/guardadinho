import {
  ReceitaEmMassaError,
  editarReceitaEmMassa,
} from "@/lib/actions/receita-em-massa";
import { ReceitaEmMassaInputSchema } from "@/lib/schemas/receita-em-massa.schema";

export async function PATCH(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  const parsed = ReceitaEmMassaInputSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  try {
    const resultado = await editarReceitaEmMassa(parsed.data);
    return Response.json(resultado);
  } catch (error) {
    if (error instanceof ReceitaEmMassaError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
