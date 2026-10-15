import {
  InvestimentoError,
  salvarConfiguracaoInvestimentos,
} from "@/lib/actions/investimentos";
import { ConfiguracaoInvestimentosInputSchema } from "@/lib/schemas/investimento.schema";

/** Salva saldo inicial, meta, verba e dia do ciclo (spec 037, RF16). */
export async function PATCH(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  const parsed = ConfiguracaoInvestimentosInputSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  try {
    const configuracao = await salvarConfiguracaoInvestimentos(parsed.data);
    return Response.json(configuracao);
  } catch (error) {
    if (error instanceof InvestimentoError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
