import { buscarResumoInvestimentos } from "@/lib/queries/investimentos";

/** Dados consolidados de Investimentos (spec 037, RNF02). */
export async function GET() {
  try {
    const resumo = await buscarResumoInvestimentos();
    return Response.json(resumo);
  } catch {
    return Response.json(
      { error: "Não foi possível carregar Investimentos. Tente novamente." },
      { status: 503 }
    );
  }
}
